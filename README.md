<div align="center">

# In Between

*The photographs you never knew you had.*

**Project concept · Browser-based photography · Local processing**

</div>

You put down your coffee, glance at the camera and start laughing. Nobody took a photo. Someone did take a video.

**In Between** is an idea for a browser app that finds those fleeting moments and lays them out like a photographer’s contact sheet. Pick the ones that feel like you and save them as photos.

This repository documents the idea and the first build plan. There’s no app to install yet.

## The moment I want to find

Imagine a gallery suggests a photo at **00:12.4**. You like it, but you remember a little smile just before it. Tap **More like this** to open a strip of nearby frames.

| 00:11.8 | 00:12.1 | 00:12.4 | 00:12.7 |
| --- | --- | --- | --- |
| Cup comes down | **The half-smile ♡** | Looking at the camera | Laughing |

The gallery can group similar frames to keep browsing simple. You can still open the group and choose the exact expression you remember.

## First release

- [ ] Choose one or more videos from your device. Show which files the browser can play.
- [ ] Suggest sharp frames from different parts of each clip and group near-duplicates.
- [ ] Browse a soft lavender and ivory gallery by video, timestamp or favourites.
- [ ] Open **More like this** and move through the second on either side of a suggestion.
- [ ] Save one JPEG or download favourites together as a ZIP. Keep the video’s frame dimensions, orientation and framing. Apply no filters.

## How I’d build it

Start with TypeScript, the browser’s video player and Canvas. Sample small previews twice a second, compare edge detail for sharpness and group neighbouring frames by visual similarity. Keep the source clip and timestamp behind each suggestion.

For **More like this**, decode a short interval at finer steps. For downloads, return to the source video to render each selected frame at full size. This keeps a phone from having to hold hundreds of full-size photos in memory.

**Privacy goal** — Process clips on the device, with no account, media uploads or analytics. Release video references when the session ends.

### First prototype test

Open a portrait clip and a landscape clip. Find a smile between two suggestions, favourite it, then add a photo from the other clip. Switch galleries and export both. Check that the ZIP contains exactly those two moments in the correct orientation and that no media left the device.

## Later experiment · Through Someone’s Eyes

Could an optional on-device model suggest a small album that feels like someone was paying attention? Try a mix of glances, movement, quiet pauses and changing light. Let people compare the shortlist with their own favourites and bring back any frames the model skipped.

---

**What would you keep?** [Describe a moment you wish you had as a photo](https://github.com/Pikku-commits/in-between/issues/new). A sentence is enough. Please keep personal videos and photos private.
