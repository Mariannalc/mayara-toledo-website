"""Read the private source documents at build time, preserving Word line breaks."""

import json
import sys
from xml.etree import ElementTree
from zipfile import ZipFile

WORD = "{http://schemas.openxmlformats.org/wordprocessingml/2006/main}"


def paragraphs(filename):
    with ZipFile(filename) as document:
        root = ElementTree.fromstring(document.read("word/document.xml"))
    return [
        "".join(
            (element.text or "") if element.tag == WORD + "t"
            else "\n" if element.tag == WORD + "br"
            else ""
            for element in paragraph.iter()
        )
        for paragraph in root.iter(WORD + "p")
    ]


print(json.dumps([paragraphs(filename) for filename in sys.argv[1:]]))
