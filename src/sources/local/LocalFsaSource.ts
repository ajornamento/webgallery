import { isSupportedImageFile } from '../../lib/imageExtensions'
import { FileMapSource } from './FileMapSource'

function isDirectoryHandle(handle: FileSystemHandle): handle is FileSystemDirectoryHandle {
  return handle.kind === 'directory'
}

function isFileHandle(handle: FileSystemHandle): handle is FileSystemFileHandle {
  return handle.kind === 'file'
}

export class LocalFsaSource extends FileMapSource {
  private constructor() {
    super()
  }

  static async create(root: FileSystemDirectoryHandle): Promise<LocalFsaSource> {
    const source = new LocalFsaSource()
    await source.collect(root, '')
    return source
  }

  private async collect(dir: FileSystemDirectoryHandle, prefix: string): Promise<void> {
    for await (const handle of dir.values()) {
      const path = prefix ? `${prefix}/${handle.name}` : handle.name
      if (isDirectoryHandle(handle)) {
        await this.collect(handle, path)
      } else if (isFileHandle(handle) && isSupportedImageFile(handle)) {
        const file = await handle.getFile()
        this.filesById.set(path, file)
      }
    }
  }
}
