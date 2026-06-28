import { Body, Controller, Get, Post, Query, Req, ValidationPipe } from '@nestjs/common';
import type { Request } from 'express';
import { InvoiceService } from './invoice.service.js';
import { CreateInvoiceDto } from './dto/create-invoice.dto.js';

@Controller('invoices')
export class InvoiceController {
  constructor(private readonly invoiceService: InvoiceService) {}

  @Post('create')
  create(
    @Body(new ValidationPipe({ whitelist: true, forbidNonWhitelisted: true })) dto: CreateInvoiceDto,
    @Req() req: Request,
  ) {
    const baseUrl = `${req.protocol}://${req.get('host')}`;
    return this.invoiceService.create(dto, baseUrl);
  }

  @Get('last')
  findLast() {
    return this.invoiceService.findLast();
  }

  @Get('last/pdf')
  generateLastPdf(@Req() req: Request) {
    const baseUrl = `${req.protocol}://${req.get('host')}`;
    return this.invoiceService.generateLastPdf(baseUrl);
  }

  @Get('get-all')
  findAll(
    @Query('page') page?: string,
    @Query('limit') limit?: string,
  ) {
    return this.invoiceService.findAll(
      page ? parseInt(page, 10) : 1,
      limit ? parseInt(limit, 10) : 10,
    );
  }
}
