import { Controller, Get, Param, Query } from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import { Public } from '../../common/decorators/public.decorator';
import { CatalogService } from './catalog.service';
import { ProductQueryDto } from './dto/product-query.dto';

@ApiTags('catalog')
@Controller()
export class CatalogController {
  constructor(private readonly catalog: CatalogService) {}

  @Public()
  @Get('categories')
  @ApiOperation({ summary: 'List active categories' })
  categories() {
    return this.catalog.categories();
  }

  @Public()
  @Get('products')
  @ApiOperation({ summary: 'List products (search, filter, sort, paginate)' })
  products(@Query() query: ProductQueryDto) {
    return this.catalog.products(query);
  }

  @Public()
  @Get('products/:slug')
  @ApiOperation({ summary: 'Product detail by slug' })
  product(@Param('slug') slug: string) {
    return this.catalog.productBySlug(slug);
  }
}
