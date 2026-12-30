"""Build the unsigned experimental PixInsight channel. Never overwrite a signed catalog."""
from pathlib import Path
from zipfile import ZipFile, ZipInfo, ZIP_DEFLATED
from hashlib import sha1
from xml.etree import ElementTree as ET
import re
import subprocess

root = Path(__file__).resolve().parent
src = root / "src"
out = root / "updates"
catalog = out / "updates.xri"
if catalog.exists() and b"<Signature" in catalog.read_bytes():
    raise SystemExit("Signed catalog detected. Use a separate signing workspace.")
subprocess.run(["node", "test.cjs"], cwd=src, check=True)

version = re.match(r"// LineSplit (\d+\.\d+\.\d+) ", (src/"LineSplit.js").read_text()).group(1)
out.mkdir(exist_ok=True)
package = out / f"LineSplit-{version}.zip"
with ZipFile(package, "w") as archive:
    header = "#feature-id LineSplit : NAAMAH Systems > LineSplit\n#feature-icon LineSplit.svg\n#feature-info Experimental dual-band emission line extraction for ASI585MC Pro.\n\n"
    data = header + (src / "LineSplit.js").read_text(encoding="utf-8-sig")
    member = ZipInfo("src/scripts/LineSplit/LineSplit.js", (2026,12,30,0,0,0))
    member.external_attr = 0o644 << 16
    archive.writestr(member, data.encode("utf-8"), compress_type=ZIP_DEFLATED, compresslevel=9)
    icon = ZipInfo("src/scripts/LineSplit/LineSplit.svg", member.date_time)
    icon.external_attr = member.external_attr
    ET.parse(src / "LineSplit.svg")
    archive.writestr(icon, (src / "LineSplit.svg").read_text(encoding="utf-8").encode("utf-8"), compress_type=ZIP_DEFLATED, compresslevel=9)
xri = ET.Element("xri", version="1.0")
platform = ET.SubElement(xri, "platform", os="all", arch="noarch", version="1.9.6:1.9.6")
item = ET.SubElement(platform,"package", fileName=package.name, sha1=sha1(package.read_bytes()).hexdigest(),
                     type="script", releaseDate="20261230")
ET.SubElement(item,"title").text = f"LineSplit {version} (experimental, unsigned)"
ET.SubElement(item,"description").text = "LineSplit now appears under Script > NAAMAH Systems with its own icon. Italian interface."
ET.indent(xri)
ET.ElementTree(xri).write(catalog, encoding="utf-8", xml_declaration=True)
print(package.name, item.get("sha1"))
