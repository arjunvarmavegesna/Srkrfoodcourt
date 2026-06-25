import { Body, Controller, Get, Param, Patch, Post, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { Roles } from '../../common/decorators/roles.decorator';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { RolesGuard } from '../../common/guards/roles.guard';
import type { AuthUser } from '../../common/auth/jwt-payload';
import { OrdersService } from './orders.service';
import { CreateOrderDto, UpdateOrderStatusDto } from './dto/order.dto';

@ApiTags('orders')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard)
@Controller('orders')
export class OrdersController {
  constructor(private readonly orders: OrdersService) {}

  @Post()
  @ApiOperation({ summary: 'Create an order (pending payment)' })
  create(@CurrentUser() user: AuthUser, @Body() dto: CreateOrderDto) {
    return this.orders.create(user.sub, dto);
  }

  @Get()
  @ApiOperation({ summary: 'My order history' })
  list(@CurrentUser() user: AuthUser) {
    return this.orders.listForUser(user.sub);
  }

  @Get('kitchen/active')
  @Roles('KITCHEN_STAFF', 'CASHIER', 'ADMIN', 'SUPER_ADMIN')
  @ApiOperation({ summary: 'Live kitchen queue — active paid orders (staff only)' })
  kitchenQueue() {
    return this.orders.kitchenQueue();
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get one of my orders' })
  getOne(@CurrentUser() user: AuthUser, @Param('id') id: string) {
    return this.orders.getForUser(user.sub, id);
  }

  @Patch(':id/status')
  @Roles('KITCHEN_STAFF', 'CASHIER', 'ADMIN', 'SUPER_ADMIN')
  @ApiOperation({ summary: 'Advance order status (staff only)' })
  advance(@Param('id') id: string, @Body() dto: UpdateOrderStatusDto) {
    return this.orders.advanceStatus(id, dto.status);
  }
}
