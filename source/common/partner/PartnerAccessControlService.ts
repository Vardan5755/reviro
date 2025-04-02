import {
    IUserProfile
} from "@modules/auth-service/authorization/authorize/io/IVerifiedRequest";
import { WhereOptions } from "sequelize";

export interface PartnerAccessControlService
{
    filterBasedOnPartner<T extends Record<string, any>>(
        data: T[],
        userProfile: IUserProfile,
        partnerKey?: keyof T,
        excludeUserKey?: keyof T
    ): T[];

    filterBasedOnPartners<T extends Record<string, any>>(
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

    buildPartnerWhere<T extends Record<string, any>>(
        userProfile: IUserProfile,
        baseWhere?: WhereOptions<T>,
        partnerKey?: keyof T,
        excludeUserKey?: keyof T
    ): WhereOptions<T>;

    buildMultiPartnerWhere<T extends Record<string, any>>(
        userProfile: IUserProfile,
        baseWhere?: WhereOptions<T>,
        partnerKey?: keyof T
    ): WhereOptions<T> | undefined;
}
