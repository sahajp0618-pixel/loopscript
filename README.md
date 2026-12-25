<p align="center"><img src="docs/logo.svg" alt="Loopscript" width="320"></p>

<h3 align="center">Write greeting cards in real ink, with an Ender 3.</h3>

<p align="center"><b><a href="docs/install.md">Installation guide with pictures</a></b> &nbsp;·&nbsp; <b><a href="#on-a-mac">Install on a Mac</a></b> &nbsp;·&nbsp; <b><a href="#on-windows">Install on Windows</a></b></p>

![The Loopscript app, simulating the machine as it picks up a card](docs/studio.png)

Loopscript turns an old Ender 3 into a machine that writes cards by itself, one after another. This is the app that runs it. Design a card, add the names, pick your pens, connect the printer and press **Write cards**.

**[Watch the one-minute demo](docs/demo.mp4)** (with sound). It is a 3D animation of the design.

## Type in your own handwriting

Copy one paragraph by hand, take a photo, and Loopscript learns your letters. After that, whatever you type comes out in your handwriting.

1. Open **Handwriting** in the app and copy the paragraph onto plain paper with a dark pen.
2. Add the photo. iPhone photos, scans and PDF pages from an iPad work too on a Mac. On Windows, use a JPG or PNG.
3. Look over your letters, redraw any that came out wrong, and press **Use it on my card**.

You can also write the paragraph on an iPad at [loopscript-one.vercel.app](https://loopscript-one.vercel.app/#/handwriting), save the handwriting file, and open it in the app. Your photo is read on your own device and is never uploaded.

You don't need a printer to try any of this. Open **Setup** and choose the practice printer.

Stuck on a step? The **[installation guide](docs/install.md)** shows every click, with arrows.

## On a Mac

### The quick way

You need [Node.js](https://nodejs.org) for this one. Open **Terminal**, paste this line and press Return:

```sh
npx --yes --allow-remote=all https://github.com/sahajp0618-pixel/loopscript/releases/latest/download/install.tgz
```

It downloads Loopscript, checks the download, puts it in your **Applications** folder and opens it.

### Or download it

| Your Mac | Download |
| --- | --- |
| Apple chip (M1 or newer) | [Loopscript-mac-arm64.dmg](https://github.com/sahajp0618-pixel/loopscript/releases/latest/download/Loopscript-mac-arm64.dmg) |
| Intel chip | [Loopscript-mac-x64.dmg](https://github.com/sahajp0618-pixel/loopscript/releases/latest/download/Loopscript-mac-x64.dmg) |

Not sure which? Look in the Apple menu, under **About This Mac**. If your Mac says Loopscript "will not open in macOS 28", you have the Intel version on an Apple chip Mac. Download the Apple chip one and replace it.

1. Open the file and drag Loopscript into Applications. If you skip the drag, Loopscript moves itself there the first time it opens.
2. Open Loopscript. The first time, your Mac says it can't check the app. Press **Done**.
3. Go to **System Settings > Privacy & Security**, scroll down and press **Open Anyway** next to Loopscript.

You only do this once. The message appears because the app isn't registered with Apple yet. The quick way above skips it.

**To remove it,** drag Loopscript from Applications to the Trash.

## On Windows

You need 64-bit Windows 10 or 11.

### The quick way

You need [Node.js](https://nodejs.org) for this one. Open **Command Prompt** from the Start menu, paste this line and press Enter:

```bat
npx --yes --allow-remote=all https://github.com/sahajp0618-pixel/loopscript/releases/latest/download/install.tgz
```

It downloads Loopscript, checks the download, installs it, adds it to the **Start menu** and desktop, and opens it. Use Command Prompt, because PowerShell often blocks `npx`.

### Or download it

1. Download [Loopscript-windows.exe](https://github.com/sahajp0618-pixel/loopscript/releases/latest/download/Loopscript-windows.exe) and open it.
2. If Windows says it protected your PC, press **More info**, then **Run anyway**. The message appears because the app isn't registered with Microsoft yet.

**To remove it,** go to **Settings > Apps > Installed apps**.

## Updating

Quit Loopscript, then install it again the same way. Your cards and settings stay.

## Connecting your printer

![Computer render of the finished machine, an Ender 3 with a pen holder and a row of pens](docs/machine.jpg)

Read the **[Safety guide](docs/safety.md)** first. Then open **Setup** in the app. It walks you through putting Loopscript's own firmware on the printer and checking each part. It is made for the Ender 3 with a Creality 4.2.2, 4.2.7 or older V1.1.4 board. The newer two install from a memory card. The app installs the V1.1.4 over USB, and some of those boards also need an Arduino once, as a helper.

> [!IMPORTANT]
> The firmware has passed its tests in simulation, but it hasn't run on a real printer yet. Follow Setup step by step, and keep a hand near the power switch the first time.

Everything is inside the app. It works without the internet, and your cards stay on your computer.

## Building it yourself

The [desktop](desktop) folder makes the installers and the [install](install) folder is the command above. The Studio and the firmware are in a private repository, so the installers can't be built from this one alone.

## Terms, privacy and safety

| | |
| --- | --- |
| [Terms of Use](docs/terms.md) | What you may do with Loopscript, and what we don't promise |
| [Privacy Policy](docs/privacy.md) | No accounts, no tracking, and your photos are never uploaded |
| [Safety guide](docs/safety.md) | Read this before you build the machine or connect a printer |
| [Licenses](docs/licenses.md) | The open source software and fonts inside, with [their full texts](docs/THIRD-PARTY.txt) |

Loopscript is made by Sahaj Patel. It is free to use, all rights reserved. Questions or problems? [Leave a comment](https://github.com/sahajp0618-pixel/loopscript/issues/new). See [LICENSE.txt](LICENSE.txt). It is not made or endorsed by Creality, Sharpie, BIC, Apple, Microsoft or any other company named here.
