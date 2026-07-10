import { Module } from '@nestjs/common';
import { JwtModule } from '@nestjs/jwt';
import { APP_CONFIG } from '../../config/config.module';
import type { AppConfig } from '../../config/configuration';
import { UsersModule } from '../users/users.module';
import { AuthController } from './auth.controller';
import { AuthService } from './auth.service';
import { TokenService } from './token.service';
import { OtpService } from './otp/otp.service';
import { OTP_PROVIDER, type OtpProvider } from './otp/otp-provider.interface';
import { ConsoleOtpProvider } from './otp/console-otp.provider';
import { WhatsappOtpProvider } from './otp/whatsapp-otp.provider';

@Module({
  imports: [UsersModule, JwtModule.register({ global: true })],
  controllers: [AuthController],
  providers: [
    AuthService,
    TokenService,
    OtpService,
    {
      provide: OTP_PROVIDER,
      inject: [APP_CONFIG],
      useFactory: (config: AppConfig): OtpProvider =>
        config.otp.provider === 'whatsapp'
          ? new WhatsappOtpProvider(config.otp.whatsapp, Math.round(config.otp.ttl / 60))
          : new ConsoleOtpProvider(),
    },
  ],
  exports: [AuthService, TokenService],
})
export class AuthModule {}
