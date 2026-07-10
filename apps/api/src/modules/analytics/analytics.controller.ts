import { Controller, Get, Header, Query, Res, UseGuards } from '@nestjs/common';
import type { Response } from 'express';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { Roles } from '../../common/decorators/roles.decorator';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { RolesGuard } from '../../common/guards/roles.guard';
import { AnalyticsService } from './analytics.service';

type Range = 'today' | 'week' | 'month';
const clean = (r?: string): Range => (r === 'week' || r === 'month' ? r : 'today');

@ApiTags('analytics')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles('ADMIN', 'SUPER_ADMIN')
@Controller('analytics')
export class AnalyticsController {
  constructor(private readonly analytics: AnalyticsService) {}

  @Get('dashboard')
  @ApiOperation({ summary: 'Dashboard metrics for a range (manager+)' })
  dashboard(@Query('range') range?: string) {
    return this.analytics.dashboard(clean(range));
  }

  @Get('export')
  @Header('Content-Type', 'text/csv')
  @ApiOperation({ summary: 'Export orders as CSV (manager+)' })
  async export(@Query('range') range: string | undefined, @Res() res: Response) {
    const r = clean(range);
    const csv = await this.analytics.exportCsv(r);
    res.setHeader('Content-Disposition', `attachment; filename="srkr-orders-${r}.csv"`);
    res.send(csv);
  }
}
