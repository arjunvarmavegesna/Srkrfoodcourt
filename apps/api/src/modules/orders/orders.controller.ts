import { Body, Controller, Get, Param, Patch, Post, Query, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { Roles } from '../../common/decorators/roles.decorator';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { RolesGuard } from '../../common/guards/roles.guard';
import type { AuthUser } from '../../common/auth/jwt-payload';
import { OrdersService } from './orders.service';
import {
  CreateOrderDto,
  ManageOrdersQueryDto,
  UpdateOrderStatusDto,
  VerifyPickupDto,
} from './dto/order.dto';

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

  @Get('pickup/ready')
  @Roles('CASHIER', 'ADMIN', 'SUPER_ADMIN')
  @ApiOperation({ summary: 'Orders ready for pickup (billing clerk)' })
  readyForPickup() {
    return this.orders.readyForPickup();
  }

  @Post('pickup/verify')
  @Roles('CASHIER', 'ADMIN', 'SUPER_ADMIN')
  @ApiOperation({ summary: 'Verify a student’s pickup OTP (billing clerk)' })
  verifyPickup(@CurrentUser() user: AuthUser, @Body() dto: VerifyPickupDto) {
    return this.orders.verifyPickup(user.sub, dto.otp);
  }

  @Get('manage')
  @Roles('ADMIN', 'SUPER_ADMIN')
  @ApiOperation({ summary: 'All orders — filter/search/sort/paginate (manager+)' })
  manageList(@Query() query: ManageOrdersQueryDto) {
    return this.orders.listForAdmin(query);
  }

  @Get('manage/:id')
  @Roles('ADMIN', 'SUPER_ADMIN')
  @ApiOperation({ summary: 'Single order detail (manager+)' })
  manageOne(@Param('id') id: string) {
    return this.orders.getForAdmin(id);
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
