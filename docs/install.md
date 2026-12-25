# Install Loopscript

Follow the orange arrows. It takes about five minutes, and you don't need a printer to try it.

## What you need

| Your computer | What it needs |
| --- | --- |
| Mac | macOS 13 or newer |
| Windows | 64-bit Windows 10 or 11 |

You also need about 500 MB of free space. iPads and phones can't run the app, but you can design cards and add your handwriting on [the website](https://loopscript-one.vercel.app/#/handwriting).

## Download it

Download the app, then follow the steps for your computer.

| Computer | Download |
| --- | --- |
| Mac with an Apple chip (M1 or newer) | [Loopscript-mac-arm64.dmg](https://github.com/sahajp0618-pixel/loopscript/releases/latest/download/Loopscript-mac-arm64.dmg) |
| Mac with an Intel chip | [Loopscript-mac-x64.dmg](https://github.com/sahajp0618-pixel/loopscript/releases/latest/download/Loopscript-mac-x64.dmg) |
| Windows | [Loopscript-windows.exe](https://github.com/sahajp0618-pixel/loopscript/releases/latest/download/Loopscript-windows.exe) |

Not sure which Mac you have? Open the Apple menu in the top left corner and choose **About This Mac**.

## On a Mac

### 1. Drag Loopscript into Applications

Open the file you downloaded. Drag the yellow Loopscript icon onto the blue folder and let go.

![The Loopscript window, with an arrow from the yellow app icon to the blue Applications folder](install/mac-1-drag.webp)

### 2. Open it, then press Done

Open your **Applications** folder and double-click **Loopscript**. Your Mac says it was not opened. That is expected, because the app isn't registered with Apple yet.

Press **Done**. Don't press the blue button, because that moves the app to the Trash.

![The message that Loopscript was not opened, with an arrow to the Done button and a cross on Move to Trash](install/mac-2-done.webp)

### 3. Press Open Anyway

Open **System Settings**, choose **Privacy & Security** on the left, and scroll down to **Security**. Press **Open Anyway** next to Loopscript.

![The Security section of System Settings, with an arrow to the Open Anyway button](install/mac-3-anyway.webp)

If your Mac asks once more, press **Open Anyway** again and enter your Mac password or use Touch ID. You only do this once.

## On Windows

### 1. Open the file

Open **Loopscript-windows.exe** from your Downloads folder. If your browser warns you about it, choose **Keep**.

### 2. Press More info

Windows may say that it protected your PC. That is expected, because the app isn't registered with Microsoft yet. Press **More info**.

![Drawing of the blue Windows message, with an arrow to the words More info](install/win-1-more.webp "This is a drawing. Yours may look a little different.")

### 3. Press Run anyway

A new button appears. Press **Run anyway**. Loopscript installs itself, adds itself to the Start menu and opens.

![Drawing of the same Windows message, with an arrow to the Run anyway button](install/win-2-run.webp "This is a drawing. Yours may look a little different.")

## The first time you open it

### 1. Read this and press I agree

This tells you what to know before you start. The links open the full text.

![The Before you start screen, with an arrow to the I agree button](install/app-1-agree.webp)

### 2. Try it without a printer

Choose **Setup** at the top, then **Check the machine** on the left. Press **Practise without a printer** to use a pretend one.

![The Setup page, with arrows to Setup, the check step and the practice button](install/app-2-practice.webp)

### 3. Add your handwriting

Choose **Handwriting** at the top. Copy the paragraph onto plain paper, take a photo of it, and press **Choose a photo**.

![The Handwriting page, with arrows to the paragraph and the Choose a photo button](install/app-3-photo.webp)

### 4. Use it on a card

When your letters look right, press **Use it on my card**.

![A card in a learned handwriting, with an arrow to the Use it on my card button](install/app-4-use.webp)

### 5. Write your card

Press **Message** on the left, then change the words on the right. When your printer is ready, press **Write cards**.

![The Studio, with arrows to the Message layer, its words and the Write cards button](install/app-5-studio.webp)

## Connect your printer

Read the [Safety guide](safety.md) first. Then open [Setup](https://loopscript-one.vercel.app/#/setup) in the app and follow it from step 1. It shows you how to put Loopscript's firmware on the printer and checks each part with you.

Loopscript works on Ender 3 boards marked **4.2.2**, **4.2.7** or **1.1.4**. The 1.1.4 is the older one. The app installs the firmware on it over a USB cable, and some of those boards also need an Arduino once, as a helper. Setup starts with a free check that tells you.

## Install with one line instead

If you have [Node.js](https://nodejs.org), you can skip the warnings. Open **Terminal** on a Mac or **Command Prompt** on Windows, paste this line and press Return:

```sh
npx --yes --allow-remote=all https://github.com/sahajp0618-pixel/loopscript/releases/latest/download/install.tgz
```

It downloads Loopscript, checks the download, installs it and opens it.

## Update

Quit Loopscript, then install the new version the same way. Your cards, settings and handwriting stay.

## Remove it

- **Mac:** drag Loopscript from Applications to the Trash.
- **Windows:** open **Settings > Apps > Installed apps**, find Loopscript and choose **Uninstall**.

Your saved work stays on the computer. To delete that too, follow [Deleting your information](privacy.md#deleting-your-information).

## If something goes wrong

| What you see | What to do |
| --- | --- |
| "Loopscript" Not Opened | Press **Done**, then follow [step 3 on a Mac](#3-press-open-anyway). |
| There is no Open Anyway button | Open Loopscript once more, press **Done**, and look again. The button goes away after about an hour. |
| Loopscript "will not open in macOS 28" | You have the Intel version on a Mac with an Apple chip. Download the Apple chip version and replace it. |
| The download was cut off | Delete the file and download it again. |
| Your handwriting wasn't read | Copy the whole paragraph, in capitals and small letters as shown. Use a dark pen and good light, and keep all four edges of the writing in the photo. |
| A letter looks wrong | Press that letter on the Handwriting page and draw it again. |
| No printer found | Turn the printer on and try another USB cable. Many cables only carry power. |
| A firmware install stopped halfway | The printer's screen may stay blank. That is not permanent. Plug the cable back in and start the same step in Setup again. |

Still stuck? Tell us on the [issues page](https://github.com/sahajp0618-pixel/loopscript/issues). It is public, so leave out anything private.
