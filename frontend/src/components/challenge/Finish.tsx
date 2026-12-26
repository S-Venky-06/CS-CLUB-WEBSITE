"use client";

import { useState } from "react";
import Button from "@/components/ui/Button";
import { TextField } from "@/components/ui/Field";
import Icon from "@/components/ui/icons";

const SIZE = 1080;

function load(src: string) {
  return new Promise<HTMLImageElement>((resolve, reject) => {
    const image = new Image();
    image.onload = () => resolve(image);
    image.onerror = reject;
    image.src = src;
  });
}

/** Draws the picture on this device. Nothing about it is sent anywhere. */
async function draw(name: string) {
  const [lock, mark] = await Promise.all([load("/lock/open-down.webp"), load("/club-mark.webp"), document.fonts.ready]);
  const canvas = document.createElement("canvas"), pen = canvas.getContext("2d")!;
  canvas.width = canvas.height = SIZE;
  const styles = getComputedStyle(document.documentElement);
  const title = `${styles.getPropertyValue("--font-title")}, sans-serif`, body = `${styles.getPropertyValue("--font-body")}, sans-serif`;
  const glow = (x: number, y: number, radius: number, colour: string) => {
    const fill = pen.createRadialGradient(x, y, 0, x, y, radius);
    fill.addColorStop(0, colour);
    fill.addColorStop(1, "transparent");
    pen.fillStyle = fill;
    pen.fillRect(0, 0, SIZE, SIZE);
  };
  const text = (words: string, y: number, size: number, family: string, colour: string | CanvasGradient, weight = 700) => {
    pen.fillStyle = colour;
    do pen.font = `${weight} ${size--}px ${family}`;
    while (pen.measureText(words).width > SIZE - 140 && size > 20);
    pen.fillText(words, SIZE / 2, y);
  };

  pen.fillStyle = "#0A0710";
  pen.fillRect(0, 0, SIZE, SIZE);
  glow(300, 180, 640, "rgb(84 39 106 / 0.6)");
  glow(900, 800, 620, "rgb(178 58 135 / 0.35)");
  pen.fillStyle = "rgb(110 60 140 / 0.3)";
  for (let x = 20; x < SIZE; x += 40) for (let y = 20; y < SIZE; y += 40) pen.fillRect(x, y, 2, 2);
  glow(SIZE / 2, 400, 420, "rgb(244 120 32 / 0.35)");
  pen.drawImage(lock, SIZE / 2 - 300, 70, 600, 600);
  // The light fades out before the picture of the lock ends.
  const fade = pen.createLinearGradient(0, 590, 0, 670);
  fade.addColorStop(0, "transparent");
  fade.addColorStop(1, "#0A0710");
  pen.fillStyle = fade;
  pen.fillRect(SIZE / 2 - 300, 590, 600, 81);

  const sunset = pen.createLinearGradient(220, 0, 860, 0);
  sunset.addColorStop(0, "#D04E9F");
  sunset.addColorStop(1, "#FFA24A");
  pen.textAlign = "center";
  text("I broke the lock", 755, 92, title, sunset);
  text(name || "3 of 3 puzzles solved", 835, 54, title, "#EDEAF2");
  const day = new Intl.DateTimeFormat("en-IN", { day: "numeric", month: "long", year: "numeric", timeZone: "Asia/Kolkata" }).format(new Date());
  text(name ? `3 of 3 puzzles solved, ${day}` : day, 890, 32, body, "#A9A2B5", 500);

  const markHeight = 66, markWidth = (mark.width / mark.height) * markHeight;
  pen.font = `700 34px ${title}`;
  const wide = markWidth + 18 + pen.measureText("Cybersecurity Club of GCET").width, left = (SIZE - wide) / 2;
  pen.drawImage(mark, left, 950, markWidth, markHeight);
  pen.textAlign = "left";
  pen.fillStyle = "#EDEAF2";
  pen.fillText("Cybersecurity Club of GCET", left + markWidth + 18, 995);
  return new Promise<Blob>((resolve, reject) => canvas.toBlob((blob) => (blob ? resolve(blob) : reject()), "image/png"));
}

export default function Finish() {
  const [name, setName] = useState("");
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState("");

  async function save() {
    setBusy(true);
    setProblem("");
    try {
      const url = URL.createObjectURL(await draw(name.trim()));
      const link = document.createElement("a");
      link.href = url;
      link.download = "i-broke-the-lock.png";
      link.click();
      setTimeout(() => URL.revokeObjectURL(url), 10_000);
    } catch {
      setProblem("The picture couldn't be made. Check your connection and try again.");
    }
    setBusy(false);
  }

  return (
    <section className="glass-prominent glass-line p-6 sm:p-9">
      <h2 className="text-3xl sm:text-4xl">You <span className="gradient-text">broke the lock</span></h2>
      <p className="mt-3 max-w-xl text-lg text-haze">That was a small taste of a capture-the-flag contest. Save a picture to share. It&apos;s made on your device, and your name isn&apos;t sent anywhere.</p>
      <div className="mt-6 grid items-end gap-3 sm:max-w-xl sm:grid-cols-[1fr_auto]">
        <TextField id="finisher" label="Name on the picture (optional)" maxLength={40} autoComplete="name" value={name} onChange={(event) => setName(event.target.value)} />
        <Button className="min-h-12!" busy={busy} onClick={() => void save()}><Icon name="download" />Save the picture</Button>
      </div>
      {problem && <p role="alert" className="mt-3 font-medium text-bad">{problem}</p>}
    </section>
  );
}
