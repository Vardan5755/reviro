import {PartnerAccessControlServiceImpl} from '@common/partner/impl/PartnerAccessControlServiceImpl';
import {PartnerAccessControlService} from '@common/partner/PartnerAccessControlService';
import {AuthorizationError} from '@errors/AuthorizationError';
import {InstantiationError} from '@errors/InstantiationError';
import {IUserProfile} from '@modules/auth-service/authorization/authorize/io/IVerifiedRequest';
import {Op} from "sequelize";

describe("PartnerAccessControlServiceImpl", (): void => {
    let service: PartnerAccessControlServiceImpl;
    const userProfile: IUserProfile = {
        id: "1",
        partner_id: "1"
    } as IUserProfile;

    beforeEach((): void => {
        service = PartnerAccessControlServiceImpl.getInstance();
    });

    describe("constructor", (): void => {
        it("should throw an error if instantiated directly", (): void => {
            expect((): PartnerAccessControlServiceImpl => new PartnerAccessControlServiceImpl((): void => {
            })).toThrow(InstantiationError);
        });

        it("should not throw an error if instantiated via getInstance", (): void => {
            expect((): PartnerAccessControlService => PartnerAccessControlServiceImpl.getInstance()).not.toThrowError();
        });
    });

    describe("filterByPartner", (): void => {

        const userProfile: IUserProfile = {
            id: "2",
            partner_id: "1"
        } as IUserProfile;

        it("should filter data correctly when user is external", (): void => {
            const data = [
                {partners: [{partner_id: "1"}], id: "1", name: "Entity 1"},
                {partners: [{partner_id: "1"}], id: "2", name: "Entity 2"},
                {partners: [{partner_id: "2"}], id: "3", name: "Entity 3"}
            ];

            const result = service.filterBasedOnPartners(data, userProfile);
            expect(result).toEqual([
                {partners: [{partner_id: "1"}], id: "1", name: "Entity 1"},
                {partners: [{partner_id: "1"}], id: "2", name: "Entity 2"}
            ]);
        });


        it("should return all data if userProfile.partner_id is missing", (): void => {
            const data = [
                {partners: [{partner_id: "1"}], id: "1", name: "Entity 1"},
                {partners: [{partner_id: "2"}], id: "2", name: "Entity 2"}
            ];

            const userProfileWithoutPartnerId: IUserProfile = {
                id: "2",
                partner_id: undefined
            } as IUserProfile;

            const result = service.filterBasedOnPartners(data, userProfileWithoutPartnerId);
            expect(result).toEqual(data);
        });

        it("should not exclude any data if excludeUserKey is not provided", (): void => {
            const data = [
                {partner_id: "1", user_id: "1", name: "Entity 1"},
                {partner_id: "1", user_id: "2", name: "Entity 2"},
                {partner_id: "2", user_id: "3", name: "Entity 3"},
            ];

            const result = service.filterBasedOnPartner(data, userProfile, "partner_id");
            expect(result).toEqual([
                {partner_id: "1", user_id: "1", name: "Entity 1"},
                {partner_id: "1", user_id: "2", name: "Entity 2"}
            ]);
        });


        it("should return all data if user is not external", (): void => {
            const data = [{partners: [{partner_id: "1"}], id: 1, name: "Entity 1"}];

            const result = service.filterBasedOnPartners(data, userProfile);
            expect(result).toEqual(data);
        });
    });

    describe("enforcePartnerAccess", (): void => {
        it("should throw an error if external user tries to access another partner's data", (): void => {
            const entity = {partner_id: 2};

            expect((): void => service.enforcePartnerAccess(entity, userProfile)).toThrow(AuthorizationError);
        });

        it("should not throw an error if user is internal", (): void => {
            const entity = {partner_id: "1"};

            const userProfile: IUserProfile = {
                id: "1",
                partner_id: "1"
            } as IUserProfile;

            expect((): void => service.enforcePartnerAccess(entity, userProfile)).not.toThrow();
        });
    });

    describe("enforceMultiPartnerAccess", (): void => {
        it("should throw an AuthorizationError if the user is not associated with the partner", (): void => {
            const entity = {partners: [{partner_id: "2"}]};
            const userProfile: IUserProfile = {
                id: "1",
                partner_id: "1"
            } as IUserProfile;

            expect((): void => service.enforceMultiPartnerAccess(entity, userProfile)).toThrow(AuthorizationError);
        });

        it("should not throw an error if the user is associated with the partner", (): void => {
            const entity = {partners: [{partner_id: "1"}]};
            const userProfile: IUserProfile = {
                id: "1",
                partner_id: "1"
            } as IUserProfile;

            expect((): void => service.enforceMultiPartnerAccess(entity, userProfile)).not.toThrow();
        });

        it("should not throw an error if the user is internal (i.e., has no partner_id)", (): void => {
            const entity = {partners: [{partner_id: "2"}]};
            const userProfile: IUserProfile = {
                id: "1",
                partner_id: undefined
            } as IUserProfile;

            expect((): void => service.enforceMultiPartnerAccess(entity, userProfile)).not.toThrow();
        });
    });

    describe("buildPartnerWhere", (): void => {
        it("should return baseWhere if user has no partner_id", (): void => {
            const baseWhere = {status: "active"};
            const userProfile: IUserProfile = {
                id: "1",
                partner_id: undefined
            } as IUserProfile;

            const result = service.buildPartnerWhere(userProfile, baseWhere);
            expect(result).toEqual(baseWhere);
        });

        it("should add partner_id condition if user has a partner_id", (): void => {
            const baseWhere = {status: "active"};
            const userProfile: IUserProfile = {
                id: "1",
                partner_id: "2"
            } as IUserProfile;

            const result = service.buildPartnerWhere(userProfile, baseWhere);
            expect(result).toEqual({
                ...baseWhere,
                partner_id: {[Op.eq]: "2"}
            });
        });

        it("should exclude user_id if excludeUserKey is provided", (): void => {
            const baseWhere = {status: "active"};
            const userProfile: IUserProfile = {
                id: "1",
                partner_id: "2"
            } as IUserProfile;

            const result = service.buildPartnerWhere(userProfile, baseWhere, "partner_id", "user_id");
            expect(result).toEqual({
                ...baseWhere,
                partner_id: {[Op.eq]: "2"},
                user_id: {[Op.ne]: "1"}
            });
        });

        it("should work with a custom partner key", (): void => {
            const baseWhere = {status: "active"};
            const userProfile: IUserProfile = {
                id: "1",
                partner_id: "2"
            } as IUserProfile;

            const result = service.buildPartnerWhere(userProfile, baseWhere, "custom_partner_id");
            expect(result).toEqual({
                ...baseWhere,
                custom_partner_id: {[Op.eq]: "2"}
            });
        });
    });

    describe("buildMultiPartnerWhere", (): void => {
        it("should return baseWhere if user has no partner_id", (): void => {
            const baseWhere = {status: "active"};
            const userProfile: IUserProfile = {
                id: "1",
                partner_id: undefined
            } as IUserProfile;

            const result = service.buildMultiPartnerWhere(userProfile, baseWhere);
            expect(result).toEqual(baseWhere);
        });

        it("should add partner_id condition if user has a partner_id", (): void => {
            const baseWhere = {status: "active"};
            const userProfile: IUserProfile = {
                id: "1",
                partner_id: "2"
            } as IUserProfile;

            const result = service.buildMultiPartnerWhere(userProfile, baseWhere);
            expect(result).toEqual({
                ...baseWhere,
                partner_id: {[Op.eq]: "2"}
            });
        });

        it("should work with a custom partner key", (): void => {
            const baseWhere = {status: "active"};
            const userProfile: IUserProfile = {
                id: "1",
                partner_id: "2"
            } as IUserProfile;

            const result = service.buildMultiPartnerWhere(userProfile, baseWhere, "custom_partner_id");
            expect(result).toEqual({
                ...baseWhere,
                custom_partner_id: {[Op.eq]: "2"}
            });
        });

        it("should return undefined if baseWhere is empty and user has partner_id", (): void => {
            const userProfile: IUserProfile = {
                id: "1",
                partner_id: "2"
            } as IUserProfile;

            const result = service.buildMultiPartnerWhere(userProfile);
            expect(result).toEqual({
                partner_id: {[Op.eq]: "2"}
            });
        });
    });

});
