import {
    IUserProfile
} from "@modules/auth-service/authorization/authorize/io/IVerifiedRequest";
import { IUser } from "@modules/user-service/services/io/IUser";

export interface PartnerAccessControlService
{
    filterByPartner<T extends Record<string, any>>(
        data: T[],
        userProfile: IUserProfile,
        partnerKey?: keyof T,
        excludeUserKey?: keyof T
    ): T[];

    enforcePartnerAccess<T extends Record<string, any>>(
        entity: T,
        userProfile: IUserProfile,
        partnerKey?: keyof T
    ): void;

    enforceMultiPartnerAccess<T extends Record<string, any>>(
        entity: T,
        userProfile: IUserProfile,
        partnersKey?: keyof T
    ): void;

    enforcePartnerIdIfExternalUser(user: Partial<IUser>): void;
}
