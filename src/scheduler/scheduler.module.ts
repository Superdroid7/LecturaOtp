import { Module } from '@nestjs/common';
import { EmailModule } from '../email/email.module';
import { OtpModule } from '../otp/otp.module';
import { TeamsModule } from '../teams/teams.module';
import { SchedulerService } from './scheduler.service';

@Module({
  imports: [EmailModule, OtpModule, TeamsModule],
  providers: [SchedulerService],
})
export class SchedulerModule {}
