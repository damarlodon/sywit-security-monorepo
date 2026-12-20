import re
import uuid
from pathlib import Path
from typing import Tuple

from .config import (
    AZURE_STORAGE_CONNECTION_STRING,
    AZURE_STORAGE_CONTAINER,
    LOCAL_UPLOAD_DIR,
    SECURITY_MODE,
    STORAGE_DRIVER,
)


def sanitize_filename(filename: str) -> str:
    base = Path(filename or "berkas").name
    cleaned = re.sub(r"[^A-Za-z0-9._-]", "_", base).strip("._")
    return cleaned or "berkas"


def _build_storage_name(original_name: str) -> str:
    ext = Path(original_name).suffix.lower()
    if SECURITY_MODE == "secure":
        return f"{uuid.uuid4().hex}{ext}"
    safe = sanitize_filename(original_name)
    return f"{uuid.uuid4().hex[:8]}_{safe}"


class StorageDriver:
    def save(self, original_name: str, data: bytes, content_type: str) -> str:
        raise NotImplementedError

    def read(self, stored_path: str) -> Tuple[bytes, str]:
        raise NotImplementedError

    def delete(self, stored_path: str) -> None:
        raise NotImplementedError


class LocalStorageDriver(StorageDriver):
    def __init__(self, root_dir: Path):
        self.root_dir = root_dir.resolve()
        self.root_dir.mkdir(parents=True, exist_ok=True)

    def _resolve_safe_path(self, stored_path: str) -> Path:
        candidate = (self.root_dir / Path(stored_path).name).resolve()
        if self.root_dir not in candidate.parents and candidate != self.root_dir:
            raise ValueError("Invalid storage path")
        return candidate

    def save(self, original_name: str, data: bytes, content_type: str) -> str:
        filename = _build_storage_name(original_name)
        target = self._resolve_safe_path(filename)
        target.write_bytes(data)
        return filename

    def read(self, stored_path: str) -> Tuple[bytes, str]:
        target = self._resolve_safe_path(stored_path)
        if not target.exists():
            raise FileNotFoundError(f"File not found: {stored_path}")
        return target.read_bytes(), target.name

    def delete(self, stored_path: str) -> None:
        target = self._resolve_safe_path(stored_path)
        if target.exists():
            target.unlink()


class AzureBlobStorageDriver(StorageDriver):
    def __init__(self, connection_string: str, container_name: str):
        if not connection_string:
            raise RuntimeError(
                "STORAGE_DRIVER=azure_blob membutuhkan AZURE_STORAGE_CONNECTION_STRING"
            )
        from azure.storage.blob import BlobServiceClient, ContentSettings

        self._ContentSettings = ContentSettings
        self.service = BlobServiceClient.from_connection_string(connection_string)
        self.container = self.service.get_container_client(container_name)
        try:
            self.container.create_container()
        except Exception:
            pass

    def save(self, original_name: str, data: bytes, content_type: str) -> str:
        blob_name = _build_storage_name(original_name)
        blob_client = self.container.get_blob_client(blob_name)
        blob_client.upload_blob(
            data,
            overwrite=True,
            content_settings=self._ContentSettings(content_type=content_type),
        )
        return blob_client.url

    def _extract_blob_name(self, stored_path: str) -> str:
        return stored_path.rstrip("/").split("/")[-1]

    def read(self, stored_path: str) -> Tuple[bytes, str]:
        blob_name = self._extract_blob_name(stored_path)
        blob_client = self.container.get_blob_client(blob_name)
        stream = blob_client.download_blob()
        return stream.readall(), blob_name

    def delete(self, stored_path: str) -> None:
        blob_name = self._extract_blob_name(stored_path)
        blob_client = self.container.get_blob_client(blob_name)
        blob_client.delete_blob(delete_snapshots="include")


def get_storage_driver() -> StorageDriver:
    if STORAGE_DRIVER == "azure_blob":
        return AzureBlobStorageDriver(
            AZURE_STORAGE_CONNECTION_STRING,
            AZURE_STORAGE_CONTAINER,
        )
    return LocalStorageDriver(LOCAL_UPLOAD_DIR)
