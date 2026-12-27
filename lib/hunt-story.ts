import "server-only";
import type { Briefing } from "./hunt-terminal";

// The opening letters of memories 01–07 form part of the final puzzle.
export const chapters: Record<number, { briefing: Briefing; memory: string }> = {
  1: {
    briefing: { text: "Look for a hidden directory with ls -a ~.", action: "ls -a ~" },
    memory: "That was my distress call. I left a note by the water.",
  },
  2: {
    briefing: {
      text: "A page washed up on the shore. Read down its left edge.",
      action: "cat shore.txt",
      data: [
        "Last boat across Phewa Lake.",
        "A light swings from its bow.",
        "No one is rowing.",
        "Twice it flashes.",
        "Even the hills go dark.",
        "Ripples reach the shore.",
        "Now I hear my own voice.",
      ].join("\n"),
    },
    memory: "Every light on the lake blinked at once. A voice came through the static.",
  },
  3: {
    briefing: {
      text: "Run ping.echo() in the browser console or here. Only the echoes belong to Ping.",
      action: "ping.echo()",
      data: "STATIC  F\nECHO    R\nECHO    A\nSTATIC  K\nECHO    D\nSTATIC  W\nECHO    I\nECHO    O",
    },
    memory: "Radio check. That voice was mine, calling from the other side of the lake.",
  },
  4: {
    briefing: {
      text: "Find the coordinates beside Pokhara in About. Interleave the north and east digits, starting with north. Submit six digits.",
      action: "open about",
    },
    memory: "Right below me was Pokhara. The landing lights went out one by one.",
  },
  5: {
    briefing: {
      text: "Open each project’s details. Each fuse points to one letter in its word. Restore power in fuse number order.",
      action: "open projects",
      traces: {
        "properties-api": "Fuse 03 · TRACK[3]",
        "interactive-portfolio": "Fuse 01 · CABLE[3]",
        "aws-pipeline": "Fuse 04 · LAMP[3]",
        "tenant-payments": "Fuse 02 · FUSE[4]",
      },
    },
    memory: "Each relay lit up again. My flight recorder started playing backwards.",
  },
  6: {
    briefing: {
      text: "Visit every Journey stop from newest to oldest. Each start year ends with the digit that selects its letter.",
      action: "open journey",
      traces: {
        School: "9·K   7·H   4·V",
        "Higher Secondary": "4·S   9·I   7·T",
        Engineering: "9·R   4·P   7·A",
        Internship: "7·W   4·O   9·E",
        "Software Engineer": "4·N   9·U   7·D",
      },
    },
    memory: "So I flew north into the storm. One last message is still looping in my headset.",
  },
  7: {
    briefing: {
      text: "Tap Ping in the Mission Log artwork or type listen. The Morse letters arrived in reverse order.",
      action: "listen",
      data: [
        "Headset recording · 6 letters",
        "-. / .-. / ..- / - / . / .-.",
        "",
        "A .-    D -..   E .     I ..    L .-..",
        "N -.    O ---   R .-.   T -     U ..-",
      ].join("\n"),
    },
    memory: "Oh, I sent that order to myself. My backup is scattered across the seven memories.",
  },
  8: {
    briefing: {
      text: "Read core.log. Start at 04 and follow each arrow to the next memory. The first letter of each memory is a piece of the recovery word.",
      action: "cat core.log",
      data: "START 04\n01 → 07   02 → 06   03 → 05   04 → 02\n05 → END  06 → 01   07 → 03",
    },
    memory: "I remember now. When the storm hit, I hid my memories across Bikash’s portfolio so I could find my way back. I can see the boats on Phewa Lake again. Thanks for bringing me home.",
  },
};
