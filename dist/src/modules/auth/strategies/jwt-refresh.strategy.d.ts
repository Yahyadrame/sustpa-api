import { Strategy } from 'passport-jwt';
import { ConfigService } from '@nestjs/config';
import type { Request } from 'express';
import type { JwtPayload } from './jwt.strategy';
export interface JwtRefreshPayload extends JwtPayload {
    refreshToken: string;
}
interface RequestWithCookies extends Request {
    cookies: Record<string, string | undefined>;
}
declare const JwtRefreshStrategy_base: new (...args: [opt: import("passport-jwt").StrategyOptionsWithRequest] | [opt: import("passport-jwt").StrategyOptionsWithoutRequest]) => Strategy & {
    validate(...args: any[]): unknown;
};
export declare class JwtRefreshStrategy extends JwtRefreshStrategy_base {
    constructor(config: ConfigService);
    validate(req: RequestWithCookies, payload: JwtPayload): JwtRefreshPayload;
}
export {};
