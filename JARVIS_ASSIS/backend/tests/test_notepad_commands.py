"""
test_notepad_commands.py — Unit tests for compound Notepad + write/type command parsing and content generation.
"""
import sys
import types
import unittest
from unittest.mock import patch

sys.modules.setdefault("wmi", types.ModuleType("wmi"))

from routes.jarvis_routes import (
    _strip_leading_fluff,
    _strip_markdown_fences,
    _offline_code_fallback,
    parse_command,
    generate_editor_content,
)


class TestNotepadCompoundCommands(unittest.TestCase):

    def test_strip_leading_fluff_handles_my_nexsor_variations(self):
        raw, msg = _strip_leading_fluff("my nexsor ai open notepad ad write the sum of two nuber s program in c")
        self.assertEqual(msg, "open notepad ad write the sum of two nuber s program in c")
        self.assertEqual(raw, "open notepad ad write the sum of two nuber s program in c")

    def test_strip_markdown_fences(self):
        fenced = "```c\n#include <stdio.h>\nint main() { return 0; }\n```"
        self.assertEqual(
            _strip_markdown_fences(fenced),
            "#include <stdio.h>\nint main() { return 0; }",
        )

    def test_offline_fallback_c_sum(self):
        code = _offline_code_fallback("the sum of two numbers program in c")
        self.assertIsNotNone(code)
        self.assertIn("#include <stdio.h>", code)
        self.assertIn("scanf", code)

    @patch("routes.jarvis_routes._call_gemini_rest", return_value=None)
    def test_generate_editor_content_uses_fallback_when_offline(self, mock_rest):
        code, err = generate_editor_content("the sum of two numbers program in c")
        self.assertIsNone(err)
        self.assertIn("#include <stdio.h>", code)

    @patch("routes.jarvis_routes._deliver_text_to_app")
    @patch("routes.jarvis_routes.launch_app", return_value=(True, "Opening notepad, Sir."))
    @patch("routes.jarvis_routes.generate_editor_content", return_value=("#include <stdio.h>\nint main(){return 0;}", None))
    def test_parse_command_open_notepad_and_write_program(self, mock_gen, mock_launch, mock_deliver):
        res = parse_command("my nexora ai open notepad ad write the sum of two numbers program in c")
        self.assertEqual(res["type"], "app")
        self.assertTrue(res["success"])
        mock_launch.assert_called_once_with("notepad")
        mock_gen.assert_called_once_with("the sum of two numbers program in c")
        mock_deliver.assert_called_once_with("notepad", "#include <stdio.h>\nint main(){return 0;}")

    @patch("routes.jarvis_routes._deliver_text_to_app")
    @patch("routes.jarvis_routes.launch_app", return_value=(True, "Opening notepad, Sir."))
    @patch("routes.jarvis_routes.generate_editor_content", return_value=("Today's date program", None))
    def test_compound_command_not_hijacked_by_date_or_weather(self, mock_gen, mock_launch, mock_deliver):
        res = parse_command("open notepad and write a program to print today's weather and date")
        self.assertEqual(res["type"], "app")
        self.assertTrue(res["success"])
        mock_launch.assert_called_once_with("notepad")
        mock_deliver.assert_called_once()


if __name__ == "__main__":
    unittest.main()
