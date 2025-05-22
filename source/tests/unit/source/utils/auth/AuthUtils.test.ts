import {AuthUtils} from "@utils/auth/AuthUtils";
import {IRoleTypes} from "@config/init/auth/AuthData";
import {IUserProfile} from "@modules/auth-service/authorization/authorize/io/IVerifiedRequest";
import {IRole} from "@modules/auth-service/authorization/authorize/io/IRole";
import {IGroup} from "@modules/auth-service/authorization/authorize/io/IGroup";
import {Constants} from "@common/io/Constants";

describe("AuthUtils", (): void => {
    const mockItems = [
        {id: 1, is_editable: true},
        {id: 2, is_editable: false},
    ];

    const callback = jest.fn((items: any): any => items.filter(i => i.is_editable));

    afterEach((): void => {
        jest.clearAllMocks();
    });

    describe("filterRestrictedData", (): void => {
        it("should return empty array if items is undefined", (): void => {
            const result = AuthUtils.filterRestrictedData(undefined, {} as IUserProfile, callback);
            expect(result).toEqual([]);
            expect(callback).not.toHaveBeenCalled();
        });

        it("should return original items if user is TechSuperAdmin via roles", (): void => {
            const user: IUserProfile = {
                roles: [{name: IRoleTypes.TechSuperAdmin} as IRole],
                groups: []
            } as IUserProfile;

            const result = AuthUtils.filterRestrictedData(mockItems, user, callback);
            expect(result).toEqual(mockItems);
            expect(callback).not.toHaveBeenCalled();
        });

        it("should return original items if user is TechSuperAdmin via group roles", (): void => {
            const user: IUserProfile = {
                roles: [],
                groups: [
                    {
                        roles: [{name: IRoleTypes.TechSuperAdmin} as IRole]
                    } as IGroup
                ]
            } as IUserProfile;

            const result = AuthUtils.filterRestrictedData(mockItems, user, callback);
            expect(result).toEqual(mockItems);
            expect(callback).not.toHaveBeenCalled();
        });

        it("should call callback if user is not TechSuperAdmin", (): void => {
            const user: IUserProfile = {
                roles: [{name: "SomeOtherRole"} as IRole],
                groups: [
                    {
                        roles: [{name: "AnotherRole"} as IRole]
                    } as IGroup
                ]
            } as IUserProfile;

            const result = AuthUtils.filterRestrictedData(mockItems, user, callback);
            expect(callback).toHaveBeenCalledWith(mockItems);
            expect(result).toEqual([{id: 1, is_editable: true}]);
        });

        it("should call callback if user has no roles or groups", (): void => {
            const user: IUserProfile = {
                roles: undefined,
                groups: undefined
            } as IUserProfile;

            AuthUtils.filterRestrictedData(mockItems, user, callback);
            expect(callback).toHaveBeenCalledWith(mockItems);
        });
    });

    describe('partnerIdSchema', (): void => {
        it('should return error if partner_id is not a valid UUID or INTERNAL_PARTNER_ID', (): void => {
            const invalidPartnerId = 'invalid-partner-id';

            const {error, value} = AuthUtils.partnerIdSchema.validate(invalidPartnerId);

            expect(error).toBeDefined();
            expect(error?.details[0].message).toBe('"partner_id" must be a valid UUID or admin-UUID format');
            expect(value).toBe(invalidPartnerId);
        });

        it('should validate if partner_id is a valid UUID', (): void => {
            const validUuid = '550e8400-e29b-41d4-a716-446655440000';

            const {error, value} = AuthUtils.partnerIdSchema.validate(validUuid);

            expect(error).toBeUndefined();
            expect(value).toBe(validUuid);
        });

        it('should validate if partner_id equals INTERNAL_PARTNER_ID', (): void => {
            const internalId: string = Constants.INTERNAL_PARTNER_ID;

            const {error, value} = AuthUtils.partnerIdSchema.validate(internalId);

            expect(error).toBeUndefined();
            expect(value).toBe(internalId);
        });
    });

    describe("getEffectivePartnerId", (): void => {

        it("should return INTERNAL_PARTNER_ID if user is undefined", (): void => {
            const result: string = AuthUtils.getEffectivePartnerId(undefined as any);
            expect(result).toBe(Constants.INTERNAL_PARTNER_ID);
        });

        it("should return INTERNAL_PARTNER_ID if user has no partner_id", (): void => {
            const user = {} as IUserProfile;
            const result: string = AuthUtils.getEffectivePartnerId(user);
            expect(result).toBe(Constants.INTERNAL_PARTNER_ID);
        });

        it("should return user's partner_id if present", (): void => {
            const user = {partner_id: "partner-123"} as IUserProfile;
            const result: string = AuthUtils.getEffectivePartnerId(user);
            expect(result).toBe("partner-123");
        });
    })

    describe("hasTechSuperAdminRole", (): void => {
        it("should return false if user is undefined", (): void => {
            expect(AuthUtils["hasTechSuperAdminRole"](undefined)).toBe(false);
        });

        it("should return false if no matching role or group", (): void => {
            const user: IUserProfile = {
                roles: [{name: "OtherRole"}],
                groups: [
                    {
                        roles: [{name: "AnotherRole"}]
                    }
                ]
            } as IUserProfile;
            expect(AuthUtils["hasTechSuperAdminRole"](user)).toBe(false);
        });
    });
});
