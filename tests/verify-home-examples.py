"""Execute the three homepage examples against synthetic Base64URL fixtures."""
import base64
from html.parser import HTMLParser
import os
from pathlib import Path
import subprocess


class CodeBlocks(HTMLParser):
    def __init__(self):
        super().__init__()
        self.blocks = []
        self.in_examples = False
        self.in_pre = False

    def handle_starttag(self, tag, attrs):
        if tag == "section":
            self.in_examples = dict(attrs).get("id") == "decode-key"
        if tag == "pre" and self.in_examples:
            self.in_pre = True
            self.blocks.append("")

    def handle_endtag(self, tag):
        if tag == "section":
            self.in_examples = False
        if tag == "pre" and self.in_examples:
            self.in_pre = False

    def handle_data(self, data):
        if self.in_pre:
            self.blocks[-1] += data


page = CodeBlocks()
page.feed(Path("dist/index.html").read_text())
node, python, php = page.blocks
for length in (32, 48, 64):
    raw = bytes(range(255, 255 - length, -1))
    encoded = base64.urlsafe_b64encode(raw).decode().rstrip("=")
    for command in (
        ["node", "-e", node + "\nprocess.stdout.write(key.toString('hex'));"],
        ["python3", "-c", python + "\nprint(key.hex())"],
        [os.environ.get("PHP_BIN", "php"), "-r",
         "putenv('JWT_SECRET=" + encoded + "');\n" + php + "\necho bin2hex($key);"],
    ):
        output = subprocess.check_output(command, env={**os.environ, "JWT_SECRET": encoded})
        if output.decode().strip() != raw.hex():
            raise ValueError(f"Incorrect decoded bytes for {command[0]} ({length} bytes)")
print("All three examples recovered the expected 32, 48 and 64 bytes.")
