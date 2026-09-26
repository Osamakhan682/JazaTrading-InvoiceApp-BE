import { Injectable } from '@nestjs/common';
import PDFDocument from 'pdfkit';
import { createWriteStream, existsSync, mkdirSync } from 'node:fs';
import { join } from 'node:path';

const STORAGE_DIR = join(process.cwd(), 'storage', 'invoices');

interface InvoiceItemData {
  description: string;
  qty: number;
  fobPrice: number;
  amount: number;
}

interface InvoiceData {
  id: number;
  invoiceDate: string;
  customerName: string;
  customerAddress: string;
  customerId: string;
  terms: string;
  shippingTerm: string;
  currency: string;
  items: InvoiceItemData[];
}

@Injectable()
export class InvoicePdfService {
  async generate(invoice: InvoiceData): Promise<string> {
    if (!existsSync(STORAGE_DIR)) {
      mkdirSync(STORAGE_DIR, { recursive: true });
    }

    const filename = `invoice-${invoice.id}.pdf`;
    const filePath = join(STORAGE_DIR, filename);

    return new Promise((resolve, reject) => {
      const doc = new PDFDocument({ margin: 50, size: 'A4' });
      const stream = createWriteStream(filePath);

      doc.pipe(stream);

      doc.font('Helvetica-Bold').fontSize(18).fillColor('#1f4e78').text('JAZA TRADING COMPANY LTD.', 50, doc.y, { continued: true });
      doc.font('Helvetica-Bold').fontSize(15).fillColor('#2f75b5').text('PROFORMA INVOICE', { align: 'right' });

      doc.font('Helvetica').fontSize(10).fillColor('black');

      const addressY = doc.y;
      doc.moveDown(1);
      doc.text('4-4-16 A, EDA MINAMI TSUZUKI KU');
      doc.text('KANAGAWA KEN, JAPAN 224-0007');
      doc.text('Phone: 045-532-9670');

      const labelH = 16;
      const colW = 120;
      const gap = 0;
      const startX = 300;

      const rowY = 120;
      const row2Y = rowY + labelH + 22;

      const colX = (index: number) => startX + index * (colW + gap);

      const billToY = Math.max(row2Y + labelH - 15, addressY + 60);
      const billToX = 50;
      const billToW = colX(0) - billToX - 6;

      doc.rect(billToX, billToY, colW, labelH).fill('#2f75b5');
      doc
        .fillColor('white')
        .font('Helvetica-Bold')
        .fontSize(9)
        .text('BILL TO', billToX + 5, billToY + 4);
      doc.y = billToY + 19;
      doc.fillColor('black').font('Helvetica').fontSize(15);
      doc
        .text(invoice.customerName, billToX, doc.y, {
          width: billToW,
          height: 66,
          ellipsis: true,
        })
        .fontSize(10);
      invoice.customerAddress.split('\n').forEach((line) =>
        doc.text(line, billToX, doc.y, {
          width: billToW,
          height: 26,
          ellipsis: true,
        }),
      );

      doc.moveDown(0.5);

      const tableY = doc.y + 20;
      const valueY = rowY + labelH + 3;
      const valueMaxH = tableY - (row2Y + labelH + 3) - 6;

      doc.rect(colX(0), rowY, colW, labelH).fill('#2f75b5');
      doc.rect(colX(1), rowY, colW, labelH).fill('#2f75b5');
      doc.fillColor('white').font('Helvetica-Bold').fontSize(8);
      doc.text('INVOICE #', colX(0), rowY + 4, { width: colW, align: 'center' });
      doc.text('DATE', colX(1), rowY + 4, { width: colW, align: 'center' });
      doc.fillColor('#333').font('Helvetica').fontSize(9);
      doc.text(String(invoice.id), colX(0), valueY, { width: colW, align: 'center' });
      doc.text(invoice.invoiceDate, colX(1), valueY, { width: colW, align: 'center' });

      doc.rect(colX(0), row2Y, colW, labelH).fill('#2f75b5');
      doc.rect(colX(1), row2Y, colW, labelH).fill('#2f75b5');
      doc.fillColor('white').font('Helvetica-Bold').fontSize(8);
      doc.text('CUSTOMER ID', colX(0), row2Y + 4, { width: colW, align: 'center' });
      doc.text('TERMS', colX(1), row2Y + 4, { width: colW, align: 'center' });
      doc.fillColor('#333').font('Helvetica').fontSize(9);
      doc.text(invoice.customerId, colX(0), row2Y + labelH + 3, {
        width: colW,
        align: 'center',
        height: valueMaxH,
        ellipsis: true,
      });
      doc.text(invoice.terms, colX(1), row2Y + labelH + 3, {
        width: colW,
        align: 'center',
        height: valueMaxH,
        ellipsis: true,
      });

      const rowHeight = 24;
      const colBorders = [250, 320, 420];
      const totalRows = Math.max(invoice.items.length, 6);

      doc.fillColor('#2f75b5').rect(50, tableY, 500, rowHeight).fill();
      doc.fillColor('white').font('Helvetica-Bold').fontSize(10);
      doc.text('DESCRIPTION', 55, tableY + 7, { width: 180 });
      doc.text('QTY', 250, tableY + 7, { width: 60, align: 'center' });
      doc.text(`${invoice.shippingTerm} PRICE`, 320, tableY + 7, { width: 90, align: 'center' });
      doc.text('AMOUNT', 420, tableY + 7, { width: 100, align: 'center' });

      let y = tableY + rowHeight;
      let total = 0;
      const rowPositions = [tableY];

      for (let i = 0; i < totalRows; i++) {
        rowPositions.push(y);
        if (i < invoice.items.length) {
          const item = invoice.items[i];
          total += item.amount;
          doc.fillColor('black').font('Helvetica').fontSize(10);
          const textH = doc.heightOfString(item.description, { width: 180 });
          const rowH = Math.max(rowHeight, textH + 14);
          doc.text(item.description, 55, y + 7, { width: 180 });
          doc.text(String(item.qty), 250, y + 7, { width: 60, align: 'center' });
          doc.text(item.fobPrice.toFixed(2), 320, y + 7, { width: 90, align: 'right' });
          doc.text(item.amount.toFixed(2), 420, y + 7, { width: 100, align: 'right' });
          y += rowH;
        } else {
          y += rowHeight;
        }
      }
      rowPositions.push(y);

      for (const ly of rowPositions) {
        doc.moveTo(50, ly).lineTo(550, ly).strokeColor('#cccccc').lineWidth(0.5).stroke();
      }

      const tableBottom = rowPositions[rowPositions.length - 1];
      for (const cx of colBorders) {
        doc.moveTo(cx, tableY).lineTo(cx, tableBottom).strokeColor('#cccccc').lineWidth(0.5).stroke();
      }

      const boxHeight = rowHeight + 50;

      doc.rect(320, y, 100, boxHeight).fill('#bdd7ee').stroke('#cccccc');
      doc.rect(420, y, 130, boxHeight).fill('#ddebf7').stroke('#cccccc');
      doc.fillColor('black').font('Helvetica');
      doc.text('SUB TOTAL', 345, y + 7);
      doc.text(total.toFixed(2), 420, y + 7, { width: 100, align: 'right' });
      doc.fillColor('#2f75b5').font('Helvetica-Bold');
      doc.text('TOTAL', 345, y + 50);
      const sym = invoice.currency === 'Yen' ? '¥' : invoice.currency === 'Dollar' ? '$' : '€';
      doc.text(`${sym}${total.toFixed(2)}`, 420, y + 50, { width: 100, align: 'right' });

      
      const fontSize = 9;

      doc.rect(50, y, 270, 20).fill('#ddebf7');

      doc
        .font('Helvetica-Bold')
        .fontSize(fontSize)
        .fillColor('#1e3a5f')
        .text('Thank you for your business!', 50, y + (20 - fontSize) / 2 - 1, {
          width: 270,
          align: 'center',
        });

      doc.fillColor('black').font('Helvetica').fontSize(8);

      doc.text('The Bank of Mitsubishi UFJ', 55, y + 24);
      doc.text('Kohuko New Town Branch', 55, doc.y + 2);
      doc.text('Yokohama Shi, Tsuzuki Ku', 55, doc.y + 2);
      doc.text('Swift Code: BOTKJPJT', 55, doc.y + 4);
      doc.text('Bank Account No. 303-0795760', 55, doc.y + 2);
      doc.text('Account Name: JAZA TRADING COMPANY LTD.', 55, doc.y + 4);

      doc.moveDown(1.5);
      doc.font('Helvetica').fontSize(9).fillColor('#333').text('If you have any question about this invoice, please contact', { align: 'center' });

      doc.end();

      stream.on('finish', () => resolve(filename));
      stream.on('error', reject);
    });
  }
}
