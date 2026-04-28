import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Patch,
  Post,
  UploadedFile,
  UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { memoryStorage } from 'multer';

import { ProfileService } from './profile.service';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import type { JwtPayload } from '../auth/strategies/jwt.strategy';

import {
  UpdateProfileSchema,
  type UpdateProfileDto,
} from './dto/update-profile.dto';

@Controller('profile')
export class ProfileController {
  constructor(private readonly profileService: ProfileService) {}

  @Get()
  getMyProfile(@CurrentUser() user: JwtPayload) {
    return this.profileService.getMyProfile(user);
  }

  @Patch()
  updateMyProfile(@CurrentUser() user: JwtPayload, @Body() body: unknown) {
    const dto: UpdateProfileDto = UpdateProfileSchema.parse(body);
    return this.profileService.updateMyProfile(user, dto);
  }

  @Post('avatar')
  @HttpCode(HttpStatus.OK)
  @UseInterceptors(
    FileInterceptor('avatar', {
      storage: memoryStorage(),
      limits: { fileSize: 3 * 1024 * 1024 },
    }),
  )
  uploadAvatar(
    @CurrentUser() user: JwtPayload,
    @UploadedFile() file: Express.Multer.File,
  ) {
    return this.profileService.uploadAvatar(user, file);
  }

  @Delete('avatar')
  @HttpCode(HttpStatus.OK)
  removeAvatar(@CurrentUser() user: JwtPayload) {
    return this.profileService.removeAvatar(user);
  }
}
