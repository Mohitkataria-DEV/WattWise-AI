# Computer Vision extension point

Planned module: appliance QR/barcode detection and specification-label OCR.

Expected integration contract:
- Input: uploaded appliance label image.
- Output: candidate product identifier and extracted specification fields (brand, model, rated wattage, voltage, frequency).
- The user must review and confirm extracted values before an appliance record is created.
- Do not infer wattage from a product code unless a trusted product catalogue resolves that exact code.

This module is intentionally not implemented yet. The API does not currently claim to scan images.
