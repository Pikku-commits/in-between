# In Between

*The photographs you never knew you had.*

[Open the photo studio](https://pikku-commits.github.io/in-between/)

You put down your coffee, glance at the camera and start laughing. Nobody took a photo. Someone did take a video.

In Between helps you find the frame you remember, right in your browser.

## Make a contact sheet

1. Choose one or more local videos. Leave face analysis on for **Smiles** and **Eye contact**, or turn it off to scan by light, motion and sharpness alone.
2. Browse **Top 20**, **Candid moments**, **Golden light** or **Hidden gems**. Try **Through Someone’s Eyes** for a mixed album across clips. Sort by time or score. Use **Include similar** in All photos to recover grouped frames.
3. Open a picture. **More like this** shows nearby samples at 0.1-second intervals, up to one second on either side. Click a thumbnail to choose a different expression.
4. Download a JPEG directly or heart your favourites across clips and download a ZIP. The app renders from the source video at its decoded dimensions. There is no filter, crop or upscale.

Save before closing the tab or starting over. Favourites live in memory only. The app does not upload your clips, store face profiles or use analytics.

## How it works

The browser samples about twice a second, up to 900 frames per clip. Small previews keep memory use lower. A sharpness and exposure score helps choose representatives from groups of similar frames. **Through Someone’s Eyes** also considers spacing, clip variety and visual cues. These suggestions are subjective. A glance estimate can be wrong and a smile score cannot tell how someone feels.

With AI enabled, the browser loads [MediaPipe Tasks Vision](https://www.npmjs.com/package/@mediapipe/tasks-vision) from jsDelivr and the [Face Landmarker model](https://ai.google.dev/edge/mediapipe/solutions/vision/face_landmarker) from Google. Inference runs locally. If the model cannot load, visual scanning still works. The interface requests DM Sans and Playfair Display from Google Fonts. External hosts receive normal network request information such as IP addresses.

## Run locally

No build step or API keys. From this directory, run `python3 -m http.server 8080` and visit [localhost:8080](http://localhost:8080).

- `app.js` handles decoding, scoring, selection and JPEG export.
- `zip.js` builds uncompressed ZIP archives with CRC checks.
- `landscape.js` draws the lavender valley with Canvas.
- `index.html` and `style.css` provide the responsive interface.

## Practical limits

Browser codec support varies. Try H.264 MP4 if a MOV or HEVC clip will not play. Very long or high-resolution videos can be slow. Save smaller batches on phones. The ZIP export has a 480 MB guard. JPEG is a lossy format and cannot recover detail missing from the source.

## Quick check

Use a landscape and a portrait clip together. Favourite a nearby frame in the first clip and a suggested photo in the second. Switch to Favourites and download the ZIP. Verify the dimensions, orientation and contents against the individual JPEGs. Repeat with face analysis off.

[Send feedback](https://github.com/Pikku-commits/in-between/issues/new) with your browser and reproduction steps. Please keep personal photos and videos private.
