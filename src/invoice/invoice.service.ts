import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';
import { InvoicePdfService } from './invoice-pdf.service.js';
import { CreateInvoiceDto } from './dto/create-invoice.dto.js';

@Injectable()
export class InvoiceService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly pdfService: InvoicePdfService,
  ) {}

  async create(dto: CreateInvoiceDto, baseUrl: string) {
    const invoice = await this.prisma.invoice.create({
      data: {
        invoiceDate: dto.invoiceDate,
        customerName: dto.customerName,
        customerAddress: dto.customerAddress,
        customerId: dto.customerId,
        terms: dto.terms,
        shippingTerm: dto.shippingTerm,
        currency: dto.currency,
        items: {
          create: dto.items.map((item) => ({
            description: item.description,
            qty: item.qty,
            fobPrice: item.fobPrice,
            amount: item.amount,
          })),
        },
      },
      include: { items: true },
    });

    const filename = await this.pdfService.generate({
      id: invoice.id,
      invoiceDate: invoice.invoiceDate,
      customerName: invoice.customerName,
      customerAddress: invoice.customerAddress,
      customerId: invoice.customerId,
      terms: invoice.terms,
      shippingTerm: invoice.shippingTerm,
      currency: invoice.currency,
      items: invoice.items,
    });

    return {
      ...invoice,
      documentUrl: `${baseUrl}/storage/invoices/${filename}`,
    };
  }

  async generateLastPdf(baseUrl: string) {
    const invoice = await this.prisma.invoice.findFirst({
      orderBy: { createdAt: 'desc' },
      include: { items: true },
    });

    if (!invoice) return null;

    const filename = await this.pdfService.generate({
      id: invoice.id,
      invoiceDate: invoice.invoiceDate,
      customerName: invoice.customerName,
      customerAddress: invoice.customerAddress,
      customerId: invoice.customerId,
      terms: invoice.terms,
      shippingTerm: invoice.shippingTerm,
      currency: invoice.currency,
      items: invoice.items,
    });

    return {
      ...invoice,
      documentUrl: `${baseUrl}/storage/invoices/${filename}`,
    };
  }

  async findLast() {
    return this.prisma.invoice.findFirst({
      orderBy: { createdAt: 'desc' },
      include: { items: true },
    });
  }

  async findAll(page: number = 1, limit: number = 10) {
    const skip = (page - 1) * limit;
    const [data, total] = await Promise.all([
      this.prisma.invoice.findMany({
        skip,
        take: limit,
        include: { items: true },
        orderBy: { createdAt: 'desc' },
      }),
      this.prisma.invoice.count(),
    ]);

    return {
      data,
      meta: {
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit),
      },
    };
  }
}
