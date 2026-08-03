import { isSupportedImageFile } from '../../lib/imageExtensions'
import { FileMapSource } from './FileMapSource'

export class LocalFileInputSource extends FileMapSource {
  constructor(files: File[]) {
    super()
    for (const file of files) {
      if (!isSupportedImageFile(file)) continue
      const id = file.webkitRelativePath || file.name
      this.filesById.set(id, file)
    }
  }
}
