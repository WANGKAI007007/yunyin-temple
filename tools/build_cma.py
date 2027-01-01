#!/usr/bin/env python3
"""Convert three pinned, open-access Cleveland Museum of Art GLBs to geometry only.

Run with Python 3.12, numpy==2.3.5 and DracoPy==2.2.0.
Place the museum downloads in --source-dir as 1973.85.a.glb, 1986.7.glb and 1993.108.glb.
"""
import argparse
import hashlib
import json
import struct
from pathlib import Path

import DracoPy
import numpy as np

HASHES = {
    "1973.85.a": "678f3b935c5ff8f05ccfbcb2e116b5578b580befdc2debe355494509d54ed269",
    "1986.7": "e97d4f6005397f4c25a6161c6a60e55d6b055ce0c59093a1b1bb9646e2a75e70",
    "1993.108": "f2390d8ac0d94decebce3a8388b1d1bc0b2b765c9d7100545c5079fc6da2be13",
}


def source(accession, directory):
    data = (directory / f"{accession}.glb").read_bytes()
    if hashlib.sha256(data).hexdigest() != HASHES[accession]:
        raise ValueError(f"{accession}: source GLB changed, review before rebuilding")
    return data


def geometry(data):
    # All three pinned files have one node with one Draco-compressed mesh.
    magic, version, length, size, kind = struct.unpack_from("<4sIII4s", data)
    if (magic, version, length, kind) != (b"glTF", 2, len(data), b"JSON"):
        raise ValueError("Unexpected GLB header")
    doc = json.loads(data[20 : 20 + size])
    binary = memoryview(data)[28 + size :]
    node, = doc["nodes"]
    point_sets, index_sets = [], []
    offset = 0
    for primitive in doc["meshes"][node["mesh"]]["primitives"]:
        ext = primitive["extensions"]["KHR_draco_mesh_compression"]
        view = doc["bufferViews"][ext["bufferView"]]
        start = view.get("byteOffset", 0)
        mesh = DracoPy.decode(bytes(binary[start : start + view["byteLength"]]))
        points = mesh.points.astype(np.float64)
        faces = mesh.faces.astype(np.int64)
        # Only discard triangles already collapsed by the source quantization.
        a, b, c = points[faces].transpose(1, 0, 2)
        cross = np.cross(b - a, c - a)
        point_sets.append(points)
        index_sets.append(faces[np.any(cross != 0, axis=1)] + offset)
        offset += len(points)

    # Weld coincident texture seams, preserving all distinct scan positions.
    xyz, remap = np.unique(np.concatenate(point_sets), axis=0, return_inverse=True)
    faces = remap.reshape(-1)[np.concatenate(index_sets)]
    if "rotation" in node:
        x, y, z, w = np.array(node["rotation"]) / np.linalg.norm(node["rotation"])
        axis = np.array([x, y, z])
        t = 2 * np.cross(axis, xyz)
        xyz += w * t + np.cross(axis, t)

    low, high = xyz.min(axis=0), xyz.max(axis=0)
    origin = (low + high) * 0.5
    origin[1] = low[1]
    xyz = (xyz - origin) / (high[1] - low[1])
    a, b, c = xyz[faces].transpose(1, 0, 2)
    if np.sum(a * np.cross(b - a, c - a)) <= 0:
        raise ValueError("Expected outward, counterclockwise winding")
    return xyz.astype("<f4"), faces.astype("<u4")


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--source-dir", type=Path, default=Path.cwd())
    parser.add_argument("--output-dir", type=Path, default=Path.cwd())
    options = parser.parse_args()
    options.output_dir.mkdir(parents=True, exist_ok=True)
    for accession in HASHES:
        xyz, faces = geometry(source(accession, options.source_dir))
        path = options.output_dir / f"{accession}.bin"
        payload = struct.pack("<II", len(xyz), len(faces)) + xyz.tobytes() + faces.tobytes()
        path.write_bytes(payload)
        print(path, len(xyz), "vertices", len(faces), "triangles", hashlib.sha256(payload).hexdigest())


if __name__ == "__main__":
    main()
