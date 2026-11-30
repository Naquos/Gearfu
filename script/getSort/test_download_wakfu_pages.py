import contextlib
import io
import os
import tempfile
import unittest
from unittest.mock import Mock, patch

import download_wakfu_pages as downloader


class ProgressTests(unittest.TestCase):
    def test_estimates_per_class_and_total(self):
        output = io.StringIO()
        with patch.object(downloader, "CLASS_IDS", [11, 12]), \
                patch.object(downloader, "CLASS_PATHS", {"fr": "", "en": "", "es": ""}), \
                contextlib.redirect_stdout(output):
            downloader.report_progress({11: [36000, 36000], 12: []})

        self.assertIn("Classe 11 : 10 h 00 min 00 s (2/3 traitements)", output.getvalue())
        self.assertIn("Classe 12 : 30 h 00 min 00 s (0/3 traitements)", output.getvalue())
        self.assertIn("Total : 40 h 00 min 00 s", output.getvalue())

    def test_cached_class_and_spell_are_reused(self):
        output = io.StringIO()
        with tempfile.TemporaryDirectory() as data_dir:
            for folder, filename, content in (
                ("classes", "11.html", b'<div class="ak-elementary-spell-water"><a href="/11-name/123-spell"></a></div>'),
                ("spells", "123.html", b"cached spell"),
            ):
                path = os.path.join(data_dir, "fr", folder)
                os.makedirs(path)
                with open(os.path.join(path, filename), "wb") as file:
                    file.write(content)

            with patch.object(downloader, "DATA_DIR", data_dir), \
                    patch.object(downloader, "ERROR_DIR", os.path.join(data_dir, "errors")), \
                    patch.object(downloader, "CLASS_IDS", [11]), \
                    patch.object(downloader, "CLASS_PATHS", {"fr": "/fr/"}), \
                    patch.object(downloader, "FORCE_REFRESH", False), \
                    patch.object(downloader.sys, "argv", ["script"]), \
                    patch.object(downloader, "fetch_with_retries") as fetch, \
                    contextlib.redirect_stdout(output):
                downloader.main()

            fetch.assert_not_called()
            with open(os.path.join(data_dir, "fr", "spells", "123.html"), "rb") as file:
                self.assertEqual(file.read(), b"cached spell")

        self.assertIn("(1/1 traitements)", output.getvalue())
        self.assertIn("Total : 00 h 00 min 00 s", output.getvalue())

    def test_failed_class_counts_as_processed_and_force_refresh_is_preserved(self):
        response = Mock(
            text="<html></html>",
            content=b"<html></html>",
            headers={"Content-Type": "text/html"},
            history=[],
            status_code=200,
            url="https://example.com",
        )
        output = io.StringIO()
        with tempfile.TemporaryDirectory() as data_dir:
            for lang in ("fr", "en"):
                path = os.path.join(data_dir, lang, "classes")
                os.makedirs(path)
                with open(os.path.join(path, "11.html"), "wb") as file:
                    file.write(b"old")

            with patch.object(downloader, "DATA_DIR", data_dir), \
                    patch.object(downloader, "ERROR_DIR", os.path.join(data_dir, "errors")), \
                    patch.object(downloader, "CLASS_IDS", [11]), \
                    patch.object(downloader, "CLASS_PATHS", {"fr": "/fr/", "en": "/en/"}), \
                    patch.object(downloader, "FORCE_REFRESH", False), \
                    patch.object(downloader.sys, "argv", ["script", "--force-refresh"]), \
                    patch.object(downloader, "random_delay"), \
                    patch.object(downloader.time, "monotonic", side_effect=[0, 10, 10, 30]), \
                    patch.object(downloader, "fetch_with_retries", side_effect=[None, response]) as fetch, \
                    contextlib.redirect_stdout(output):
                downloader.main()

            self.assertEqual(fetch.call_count, 2)
            with open(os.path.join(data_dir, "fr", "classes", "11.html"), "rb") as file:
                self.assertEqual(file.read(), b"old")
            with open(os.path.join(data_dir, "en", "classes", "11.html"), "rb") as file:
                self.assertEqual(file.read(), b"<html></html>")

        self.assertIn("Estimation disponible après la première classe traitée.", output.getvalue())
        self.assertIn("Total : 00 h 00 min 10 s", output.getvalue())
        self.assertIn("Total : 00 h 00 min 00 s", output.getvalue())


if __name__ == "__main__":
    unittest.main()
