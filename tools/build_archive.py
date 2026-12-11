import argparse
import html
import json
import re
import shutil
import urllib.parse
import xml.etree.ElementTree as ET
from pathlib import Path
from zipfile import BadZipFile, ZipFile

from PIL import Image, ImageOps
import pymupdf


CATEGORIES = ("Design", "ME!", "Music", "Writing")
IMAGE_EXTENSIONS = {".jpg", ".jpeg", ".png", ".webp"}
PDF_EXTENSIONS = {".pdf"}
DOCX_EXTENSIONS = {".docx"}


def url_path(path: Path) -> str:
    return urllib.parse.quote(path.as_posix(), safe="/")


def extract_docx_text(path: Path) -> str:
    try:
        with ZipFile(path) as archive:
            xml_text = archive.read("word/document.xml")
        root = ET.fromstring(xml_text)
        namespace = {"w": "http://schemas.openxmlformats.org/wordprocessingml/2006/main"}
        paragraphs = []
        for paragraph in root.findall(".//w:p", namespace):
            texts = [node.text or "" for node in paragraph.findall(".//w:t", namespace)]
            text = "".join(texts).strip()
            if text:
                paragraphs.append(text)
        return "\n".join(paragraphs).strip()
    except (BadZipFile, KeyError, ET.ParseError):
        return ""


def infer_year(name: str) -> str:
    match = re.search(r"(19|20)\d{2}", name)
    return match.group(0) if match else ""


def needs_review(path: Path) -> bool:
    name = path.stem.lower()
    uncertain = ("某个", "微信图片", "untitled", "unknown", "unnamed", "无题")
    return any(token in name for token in uncertain)


def make_image_thumbnail(source: Path, destination: Path) -> str:
    destination.parent.mkdir(parents=True, exist_ok=True)
    with Image.open(source) as image:
        image = ImageOps.exif_transpose(image).convert("RGB")
        image.thumbnail((900, 900), Image.Resampling.LANCZOS)
        image.save(destination, "JPEG", quality=84, optimize=True)
    relative = Path("assets/archive-thumbnails") / destination.name
    return url_path(relative)


def make_pdf_thumbnail(source: Path, destination: Path) -> str:
    destination.parent.mkdir(parents=True, exist_ok=True)
    document = pymupdf.open(source)
    if document.page_count:
        page = document.load_page(0)
        pixmap = page.get_pixmap(matrix=pymupdf.Matrix(1.2, 1.2), alpha=False)
        pixmap.save(destination)
    document.close()
    if destination.suffix.lower() in {".jpg", ".jpeg"}:
        with Image.open(destination) as image:
            image.thumbnail((900, 900), Image.Resampling.LANCZOS)
            image.save(destination, "JPEG", quality=84, optimize=True)
    relative = Path("assets/archive-thumbnails") / destination.name
    return url_path(relative)


def main() -> None:
    parser = argparse.ArgumentParser(description="Build RizeStomach archive metadata")
    parser.add_argument("source", type=Path)
    parser.add_argument("--project", type=Path, default=Path(__file__).resolve().parents[1])
    args = parser.parse_args()

    source = args.source.resolve()
    project = args.project.resolve()
    destination = project / "assets" / "archive"
    thumbnail_root = project / "assets" / "archive-thumbnails"
    manifest_path = project / "archive-manifest.json"

    if not source.is_dir():
        raise SystemExit(f"Source folder not found: {source}")

    destination.mkdir(parents=True, exist_ok=True)
    thumbnail_root.mkdir(parents=True, exist_ok=True)

    works = []
    manifest = []
    sort_order = 0

    for category in CATEGORIES:
        category_source = source / category
        if not category_source.is_dir():
            continue

        for source_file in sorted(category_source.rglob("*"), key=lambda item: str(item).lower()):
            if not source_file.is_file():
                continue

            relative = source_file.relative_to(source)
            archive_file = destination / relative
            archive_file.parent.mkdir(parents=True, exist_ok=True)
            shutil.copy2(source_file, archive_file)

            relative_url = url_path(Path("assets/archive") / relative)
            extension = source_file.suffix.lower()
            subcategory = source_file.parent.relative_to(category_source).as_posix()
            if subcategory == ".":
                subcategory = ""

            stem = source_file.stem
            year = infer_year(source_file.name)
            cover_url = ""

            if extension in IMAGE_EXTENSIONS:
                thumb = thumbnail_root / f"{category.lower().replace('!', 'bang')}-{sort_order:04d}.jpg"
                cover_url = make_image_thumbnail(source_file, thumb)
            elif extension in PDF_EXTENSIONS:
                pdf_thumbnail = thumbnail_root / f"{category.lower().replace('!', 'bang')}-{sort_order:04d}.jpg"
                cover_url = make_pdf_thumbnail(source_file, pdf_thumbnail)

            description_zh = ""
            description_en = ""
            if extension in DOCX_EXTENSIONS:
                extracted = extract_docx_text(source_file)
                description_zh = " ".join(extracted.split())[:500]
                if description_zh:
                    description_en = ""

            title_en = stem
            title_zh = stem
            mime_type = {
                ".jpg": "image/jpeg",
                ".jpeg": "image/jpeg",
                ".png": "image/png",
                ".webp": "image/webp",
                ".pdf": "application/pdf",
                ".docx": "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
            }.get(extension, "application/octet-stream")

            sort_order += 1
            work = {
                "id": f"rize-{category.lower().replace('!', 'bang')}-{sort_order:04d}",
                "title_en": title_en,
                "title_zh": title_zh,
                "category": category,
                "subcategory": subcategory,
                "year": year,
                "description_en": description_en,
                "description_zh": description_zh,
                "cover_url": cover_url,
                "file_url": relative_url,
                "mime_type": mime_type,
                "needs_review": needs_review(source_file),
                "sort_order": sort_order,
                "published": True,
            }
            works.append(work)
            manifest.append({
                "source": source_file.relative_to(source).as_posix(),
                "archive": str(relative_url),
                "thumbnail": str(cover_url),
                "category": category,
                "subcategory": subcategory,
                "title": stem,
                "year": year,
                "needs_review": work["needs_review"],
            })

    manifest_path.write_text(
        json.dumps(manifest, ensure_ascii=False, indent=2),
        encoding="utf-8",
    )

    content_path = project / "content.json"
    if content_path.exists():
        content = json.loads(content_path.read_text(encoding="utf-8"))
    else:
        content = {"profile": {}, "works": []}
    content["works"] = works
    content_path.write_text(
        json.dumps(content, ensure_ascii=False, indent=2),
        encoding="utf-8",
    )

    print(json.dumps({
        "source": str(source),
        "project": str(project),
        "files": len(works),
        "thumbnails": sum(1 for work in works if work["cover_url"]),
        "needs_review": sum(1 for work in works if work["needs_review"]),
        "categories": {
            category: sum(1 for work in works if work["category"] == category)
            for category in CATEGORIES
        },
    }, ensure_ascii=False, indent=2))


if __name__ == "__main__":
    main()
