import { Body, Controller, Get, Param, Patch, Post, Query, UseGuards } from '@nestjs/common';
import { createZodDto } from 'nestjs-zod';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { createStaffSchema, updateStaffSchema } from '@srkr/shared';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { Roles } from '../../common/decorators/roles.decorator';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { RolesGuard } from '../../common/guards/roles.guard';
import type { AuthUser } from '../../common/auth/jwt-payload';
import { UsersService } from './users.service';

class CreateStaffDto extends createZodDto(createStaffSchema) {}
class UpdateStaffDto extends createZodDto(updateStaffSchema) {}

@ApiTags('admin-users')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard)
@Controller('admin')
export class UsersController {
  constructor(private readonly users: UsersService) {}

  // ── staff (super admin only) ──
  @Get('staff')
  @Roles('SUPER_ADMIN')
  staff() {
    return this.users.listStaff();
  }

  @Post('staff')
  @Roles('SUPER_ADMIN')
  createStaff(@CurrentUser() user: AuthUser, @Body() dto: CreateStaffDto) {
    return this.users.createStaff(dto, user.sub);
  }

  @Patch('staff/:id')
  @Roles('SUPER_ADMIN')
  updateStaff(@CurrentUser() user: AuthUser, @Param('id') id: string, @Body() dto: UpdateStaffDto) {
    return this.users.updateStaff(id, dto, user.sub);
  }

  @Get('activity')
  @Roles('SUPER_ADMIN')
  activity(@Query('limit') limit?: string) {
    return this.users.recentActivity(limit ? Number(limit) : 40);
  }

  // ── customers (manager+) ──
  @Get('customers')
  @Roles('ADMIN', 'SUPER_ADMIN')
  customers(@Query('q') q?: string, @Query('page') page?: string, @Query('limit') limit?: string) {
    return this.users.listCustomers(q?.trim() || undefined, Number(page) || 1, Number(limit) || 20);
  }

  @Get('customers/:id')
  @Roles('ADMIN', 'SUPER_ADMIN')
  customer(@Param('id') id: string) {
    return this.users.getCustomer(id);
  }

  @Patch('customers/:id')
  @Roles('ADMIN', 'SUPER_ADMIN')
  setBlocked(@CurrentUser() user: AuthUser, @Param('id') id: string, @Body() body: { isBlocked: boolean }) {
    return this.users.setCustomerBlocked(id, !!body.isBlocked, user.sub);
  }
}
