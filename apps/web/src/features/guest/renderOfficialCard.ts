import type { WeddingEvent } from '../../api';
import { formatFrenchDate } from '../../api';
import { getCardStyle } from './cardStyles';
import { coverCrop, detectPhotoFocus } from './photoCrop';

function wrapText(context: CanvasRenderingContext2D, value: string, width: number) {
  const words = value.trim().split(/\s+/).filter(Boolean);
  const lines: string[] = [];
  let line = '';
  for (const word of words) {
    const candidate = line ? `${line} ${word}` : word;
    if (context.measureText(candidate).width > width && line) {
      lines.push(line);
      line = word;
    } else line = candidate;
  }
  if (line) lines.push(line);
  return lines;
}

function drawText(context: CanvasRenderingContext2D, text: string, x: number, y: number, width: number, font: string, color: string, lineHeight: number) {
  if (!text.trim()) return y;
  context.font = font;
  context.fillStyle = color;
  const lines = wrapText(context, text, width);
  lines.forEach((line, index) => context.fillText(line, x, y + index * lineHeight, width));
  return y + lines.length * lineHeight;
}

async function createCanvas(event: WeddingEvent) {
  await document.fonts.ready;
  const style = getCardStyle(event.cardStyle);
  const template = new Image();
  template.src = style.image;
  await template.decode();
  const width = 1800;
  const ratioParts = style.aspectRatio.split('/').map((part) => Number(part.trim()));
  const ratio = ratioParts.length === 2 ? ratioParts[0] / ratioParts[1] : 1;
  const height = Math.round(width / ratio);
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const context = canvas.getContext('2d');
  if (!context) throw new Error('Votre navigateur ne peut pas créer la carte.');
  context.drawImage(template, 0, 0, width, height);

  if (event.coverPhotoUrl) {
    const portrait = new Image();
    portrait.src = event.coverPhotoUrl;
    await portrait.decode();
    const size = Math.round(width * (Number.parseFloat(style.photoSize) / 100));
    const photoX = Math.round(width * (Number.parseFloat(style.photoLeft) / 100));
    const photoY = Math.round(height * (Number.parseFloat(style.photoTop) / 100));
    const centerX = photoX + size / 2;
    const centerY = photoY + size / 2;
    context.save();
    context.beginPath();
    context.arc(centerX, centerY, size / 2, 0, Math.PI * 2);
    context.clip();
    const crop = coverCrop(portrait.naturalWidth, portrait.naturalHeight, size, await detectPhotoFocus(portrait));
    context.drawImage(portrait, crop.x, crop.y, crop.width, crop.height, photoX, photoY, size, size);
    context.restore();
    context.strokeStyle = style.ornamental;
    context.lineWidth = Math.max(6, width * 0.005);
    context.beginPath();
    context.arc(centerX, centerY, size / 2, 0, Math.PI * 2);
    context.stroke();
  }

  const x = width * (Number.parseFloat(style.textLeft) / 100);
  const textWidth = width * (Number.parseFloat(style.textWidth) / 100);
  const align = style.align;
  const color = style.id === 'gold-rim-red-heart' ? '#fff7e8' : '#33272b';
  const accent = style.accent;
  const top = height * (Number.parseFloat(style.textTop) / 100);
  context.textAlign = align;
  context.textBaseline = 'top';
  const anchorX = align === 'center' ? x + textWidth / 2 : x;
  const blocks = [
    { value: `${event.eventType}${event.ceremonyType ? ` · ${event.ceremonyType}` : ''}`.toLocaleUpperCase('fr-FR'), size: 9, color: accent, weight: 700 },
    { value: event.familyNames, size: 14, color: accent, serif: true },
    { value: event.coupleNames, size: 42, color: accent, serif: true },
    { value: `${formatFrenchDate(event.eventDate)} · ${event.eventTime}`, size: 13 },
    { value: event.venueName, size: 15, weight: 700 },
    { value: event.venueAddress, size: 12 },
    { value: event.receptionName ? `Réception · ${event.receptionName}` : '', size: 12, color: accent, weight: 600 },
    { value: event.receptionDate || event.receptionTime ? `${event.receptionDate ? formatFrenchDate(event.receptionDate) : ''}${event.receptionTime ? ` · ${event.receptionTime}` : ''}` : '', size: 11 },
    { value: event.receptionAddress, size: 11 },
    { value: event.invitationText, size: 12 },
    { value: event.welcomeMessage, size: 12 },
    { value: event.bibleVerse, size: 14, color: accent, serif: true },
    { value: event.additionalInfo, size: 10 }
  ];
  const nominalScale = width / 620;
  const availableHeight = height * (0.96 - Number.parseFloat(style.textTop) / 100);
  let chosenScale = nominalScale;
  let blockLines: string[][] = [];
  for (let reduction = 1; reduction >= 0.45; reduction -= 0.05) {
    let used = 0;
    const linesAtScale = blocks.map((block) => {
      if (!block.value.trim()) return [];
      const size = block.size * nominalScale * reduction;
      context.font = `${block.weight ?? 400} ${size}px ${block.serif ? '"Instrument Serif", Georgia, serif' : 'Manrope, Arial, sans-serif'}`;
      const lines = wrapText(context, block.value, textWidth);
      used += lines.length * size * 1.28 + size * 0.35;
      return lines;
    });
    if (used <= availableHeight) { chosenScale = nominalScale * reduction; blockLines = linesAtScale; break; }
    blockLines = linesAtScale;
  }
  let y = top;
  blocks.forEach((block, index) => {
    const lines = blockLines[index];
    if (!lines?.length) return;
    const size = block.size * chosenScale;
    y = drawText(context, block.value, anchorX, y, textWidth, `${block.weight ?? 400} ${size}px ${block.serif ? '"Instrument Serif", Georgia, serif' : 'Manrope, Arial, sans-serif'}`, block.color ?? color, size * 1.28) + size * 0.35;
  });
  if (y > top + availableHeight + 1) throw new Error('Les textes ne tiennent pas tous sur ce modèle. Raccourcissez certains champs ou choisissez une carte avec une zone de texte plus grande avant de télécharger.');
  return canvas;
}

function bytes(text: string) { return new TextEncoder().encode(text); }

function createPdf(jpeg: Uint8Array, width: number, height: number) {
  const chunks: Uint8Array[] = [];
  let length = 0;
  const append = (chunk: Uint8Array) => { chunks.push(chunk); length += chunk.length; };
  append(new Uint8Array([0x25, 0x50, 0x44, 0x46, 0x2d, 0x31, 0x2e, 0x34, 0x0a, 0x25, 0xe2, 0xe3, 0xcf, 0xd3, 0x0a]));
  const offsets: number[] = [0];
  const addObject = (id: number, content: Uint8Array) => {
    offsets[id] = length;
    append(bytes(`${id} 0 obj\n`));
    append(content);
    append(bytes('\nendobj\n'));
  };
  addObject(1, bytes('<< /Type /Catalog /Pages 2 0 R >>'));
  addObject(2, bytes('<< /Type /Pages /Kids [3 0 R] /Count 1 >>'));
  const pageWidth = 600;
  const pageHeight = pageWidth * height / width;
  addObject(3, bytes(`<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${pageWidth} ${pageHeight}] /Resources << /XObject << /Im0 4 0 R >> >> /Contents 5 0 R >>`));
  offsets[4] = length;
  append(bytes(`4 0 obj\n<< /Type /XObject /Subtype /Image /Width ${width} /Height ${height} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${jpeg.length} >>\nstream\n`));
  append(jpeg);
  append(bytes('\nendstream\nendobj\n'));
  const stream = bytes(`q ${pageWidth} 0 0 ${pageHeight} 0 0 cm /Im0 Do Q`);
  addObject(5, bytes(`<< /Length ${stream.length} >>\nstream\n${new TextDecoder().decode(stream)}\nendstream`));
  const xrefOffset = length;
  append(bytes(`xref\n0 6\n0000000000 65535 f \n${offsets.slice(1).map((offset) => `${String(offset).padStart(10, '0')} 00000 n \n`).join('')}trailer\n<< /Size 6 /Root 1 0 R >>\nstartxref\n${xrefOffset}\n%%EOF`));
  return new Blob(chunks.map((chunk) => chunk.slice().buffer as ArrayBuffer), { type: 'application/pdf' });
}

export async function createOfficialCardFile(event: WeddingEvent, format: 'png' | 'pdf') {
  const canvas = await createCanvas(event);
  if (format === 'png') {
    return new Promise<Blob>((resolve, reject) => canvas.toBlob((blob) => blob ? resolve(blob) : reject(new Error('Le PNG n’a pas pu être généré.')), 'image/png'));
  }
  const jpeg = await new Promise<Blob>((resolve, reject) => canvas.toBlob((blob) => blob ? resolve(blob) : reject(new Error('Le PDF n’a pas pu être généré.')), 'image/jpeg', .96));
  return createPdf(new Uint8Array(await jpeg.arrayBuffer()), canvas.width, canvas.height);
}
