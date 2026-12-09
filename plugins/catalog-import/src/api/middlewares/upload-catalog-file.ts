import type { MedusaNextFunction, MedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import { MedusaError } from "@medusajs/framework/utils"
import multer from "multer"
import { MAX_FILE_BYTES } from "../../import/csv"

// bodyParser is off for this route, so these limits are the only ones on the request body.
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: MAX_FILE_BYTES, files: 1, fields: 7, fieldSize: 256 * 1024, parts: 8, headerPairs: 50 },
}).single("file")

// An oversized or malformed upload is bad input, not a server error.
export function uploadCatalogFile(req: MedusaRequest, res: MedusaResponse, next: MedusaNextFunction): void {
  upload(req, res, (error: unknown) => {
    if (!error) {
      next()
      return
    }
    const tooLarge = error instanceof multer.MulterError && error.code === "LIMIT_FILE_SIZE"
    next(
      new MedusaError(
        MedusaError.Types.INVALID_DATA,
        tooLarge ? "The file is larger than 20 MB" : "The upload couldn't be read; attach one CSV as the file field",
      ),
    )
  })
}
