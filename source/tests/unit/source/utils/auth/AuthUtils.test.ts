import {AuthUtils} from "@utils/auth/AuthUtils";
import {IRoleTypes} from "@config/init/auth/AuthData";
import {IUserProfile} from "@modules/auth-service/authorization/authorize/io/IVerifiedRequest";
import {IRole} from "@modules/auth-service/authorization/authorize/io/IRole";
import {IGroup} from "@modules/auth-service/authorization/authorize/io/IGroup";
import {BadRequestError} from "@errors/BadRequestError";
import {IUser} from "@modules/user-service/services/io/IUser";

describe("AuthUtils", (): void => {
    const mockItems = [
        {id: 1, is_editable: true},
        {id: 2, is_editable: false},
    ];

    const callback = jest.fn((items: any): any => items.filter((i: { is_editable: any; }): any => i.is_editable));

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

    describe("isNotInternalAdmin", (): void => {
        it("should throw BadRequestError if user is undefined", (): void => {
            expect((): void => {
                AuthUtils.isNotInternalAdmin(undefined as any);
            }).toThrow(BadRequestError);

            try {
                AuthUtils.isNotInternalAdmin(undefined as any);
            } catch (error) {
                expect(error).toBeInstanceOf(BadRequestError);
                expect(error.message).toBe("User profile is required to check admin status.");
                expect(error.code).toBe(BadRequestError.INVALID_REQUEST);
            }
        });

        it("should return true if user has partner_id", (): void => {
            const user = {partner_id: "some_partner_id"} as IUserProfile;
            expect(AuthUtils.isNotInternalAdmin(user)).toBe(true);
        });

        it("should return false if user has no partner_id", (): void => {
            const user = {} as IUserProfile;
            expect(AuthUtils.isNotInternalAdmin(user)).toBe(false);
        });
    });

    describe("isChildAccount", (): void => {
        it("should throw BadRequestError if user is undefined", (): void => {
            expect((): void => {
                AuthUtils.isChildAccount(undefined as any);
            }).toThrow(BadRequestError);

            try {
                AuthUtils.isChildAccount(undefined as any);
            } catch (error) {
                expect(error).toBeInstanceOf(BadRequestError);
                expect(error.message).toBe("User account info is required to check child account status.");
                expect(error.code).toBe(BadRequestError.INVALID_REQUEST);
            }
        });

        it("should return true if user has parent_id", (): void => {
            const user = {parent_id: "some_parent_id"} as IUserProfile;
            expect(AuthUtils.isChildAccount(user)).toBe(true);
        });

        it("should return false if user has no parent_id", (): void => {
            const user = {} as IUserProfile;
            expect(AuthUtils.isChildAccount(user)).toBe(false);
        });
    });

    describe("canUpdateUser", (): void => {
        const verifiedUser = {id: "user1"} as IUserProfile;
        const targetUser = {user_id: "user2"} as IUser;

        beforeEach(() => {
            jest.spyOn(AuthUtils, "isNotInternalAdmin");
            jest.spyOn(AuthUtils, "isDirectChildAccount");
            jest.spyOn(AuthUtils, "isDirectParentAccount");
        });

        afterEach((): void => {
            jest.restoreAllMocks();
        });

        it("should return true if verifiedUser is the same as targetUser (isSelf)", (): void => {
            const userSame = {id: "user1"} as IUserProfile;
            const targetSame = {user_id: "user1"} as IUser;

            const result: boolean = AuthUtils.canUpdateUser(userSame, targetSame);
            expect(result).toBe(true);
        });

        it("should return true if user is admin (isAdmin = true)", (): void => {
            (AuthUtils.isNotInternalAdmin as jest.Mock).mockReturnValue(false);
            (AuthUtils.isDirectChildAccount as jest.Mock).mockReturnValue(false);
            (AuthUtils.isDirectParentAccount as jest.Mock).mockReturnValue(false);

            const result: boolean = AuthUtils.canUpdateUser(verifiedUser, targetUser);
            expect(AuthUtils.isNotInternalAdmin).toHaveBeenCalledWith(verifiedUser);
            expect(result).toBe(true);
        });

        it("should return false if user is a direct child (isDirectChild = true)", (): void => {
            (AuthUtils.isNotInternalAdmin as jest.Mock).mockReturnValue(true);
            (AuthUtils.isDirectChildAccount as jest.Mock).mockReturnValue(true);
            (AuthUtils.isDirectParentAccount as jest.Mock).mockReturnValue(false);

            const result: boolean = AuthUtils.canUpdateUser(verifiedUser, targetUser);
            expect(AuthUtils.isDirectChildAccount).toHaveBeenCalledWith(verifiedUser, targetUser);
            expect(result).toBe(false);
        });

        it("should return true if user is direct parent (isDirectParent = true)", (): void => {
            (AuthUtils.isNotInternalAdmin as jest.Mock).mockReturnValue(true);
            (AuthUtils.isDirectChildAccount as jest.Mock).mockReturnValue(false);
            (AuthUtils.isDirectParentAccount as jest.Mock).mockReturnValue(true);

            const result: boolean = AuthUtils.canUpdateUser(verifiedUser, targetUser);
            expect(AuthUtils.isDirectParentAccount).toHaveBeenCalledWith(verifiedUser, targetUser);
            expect(result).toBe(true);
        });

        it("should return false if user is neither self, admin, direct child, nor direct parent", (): void => {
            (AuthUtils.isNotInternalAdmin as jest.Mock).mockReturnValue(true);
            (AuthUtils.isDirectChildAccount as jest.Mock).mockReturnValue(false);
            (AuthUtils.isDirectParentAccount as jest.Mock).mockReturnValue(false);

            const result: boolean = AuthUtils.canUpdateUser(verifiedUser, targetUser);
            expect(result).toBe(false);
        });
    });


    describe("isDirectChildAccount", (): void => {
        it("should throw BadRequestError if verifiedUser is undefined", (): void => {
            expect((): void => {
                AuthUtils.isDirectChildAccount(undefined as any, {user_id: "someId"} as IUser);
            }).toThrow(BadRequestError);

            try {
                AuthUtils.isDirectChildAccount(undefined as any, {user_id: "someId"} as IUser);
            } catch (error) {
                expect(error).toBeInstanceOf(BadRequestError);
                expect(error.message).toBe("Both verified user and target user are required to check direct child account status.");
                expect(error.code).toBe(BadRequestError.INVALID_REQUEST);
            }
        });

        it("should throw BadRequestError if targetUser is undefined", (): void => {
            expect((): void => {
                AuthUtils.isDirectChildAccount({parent_id: "parentId"} as IUserProfile, undefined as any);
            }).toThrow(BadRequestError);

            try {
                AuthUtils.isDirectChildAccount({parent_id: "parentId"} as IUserProfile, undefined as any);
            } catch (error) {
                expect(error).toBeInstanceOf(BadRequestError);
                expect(error.message).toBe("Both verified user and target user are required to check direct child account status.");
                expect(error.code).toBe(BadRequestError.INVALID_REQUEST);
            }
        });

        it("should return true if verifiedUser.parent_id equals targetUser.user_id", (): void => {
            const verifiedUser = {parent_id: "parent1"} as IUserProfile;
            const targetUser = {user_id: "parent1"} as IUser;
            expect(AuthUtils.isDirectChildAccount(verifiedUser, targetUser)).toBe(true);
        });

        it("should return false if verifiedUser.parent_id does not equal targetUser.user_id", (): void => {
            const verifiedUser = {parent_id: "parent1"} as IUserProfile;
            const targetUser = {user_id: "otherId"} as IUser;
            expect(AuthUtils.isDirectChildAccount(verifiedUser, targetUser)).toBe(false);
        });
    });

    describe("isDirectParentAccount", (): void => {
        it("should throw BadRequestError if verifiedUser is undefined", (): void => {
            expect((): void => {
                AuthUtils.isDirectParentAccount(undefined as any, {parent_id: "parent1"} as IUser);
            }).toThrow(BadRequestError);

            try {
                AuthUtils.isDirectParentAccount(undefined as any, {parent_id: "parent1"} as IUser);
            } catch (error) {
                expect(error).toBeInstanceOf(BadRequestError);
                expect(error.message).toBe("Both verified user and target user are required to check direct parent account status.");
                expect(error.code).toBe(BadRequestError.INVALID_REQUEST);
            }
        });

        it("should throw BadRequestError if targetUser is undefined", (): void => {
            expect((): void => {
                AuthUtils.isDirectParentAccount({id: "verifiedId"} as IUserProfile, undefined as any);
            }).toThrow(BadRequestError);

            try {
                AuthUtils.isDirectParentAccount({id: "verifiedId"} as IUserProfile, undefined as any);
            } catch (error) {
                expect(error).toBeInstanceOf(BadRequestError);
                expect(error.message).toBe("Both verified user and target user are required to check direct parent account status.");
                expect(error.code).toBe(BadRequestError.INVALID_REQUEST);
            }
        });

        it("should return true if targetUser.parent_id equals verifiedUser.id", (): void => {
            const verifiedUser = {id: "verified1"} as IUserProfile;
            const targetUser = {parent_id: "verified1"} as IUser;
            expect(AuthUtils.isDirectParentAccount(verifiedUser, targetUser)).toBe(true);
        });

        it("should return false if targetUser.parent_id does not equal verifiedUser.id", (): void => {
            const verifiedUser = {id: "verified1"} as IUserProfile;
            const targetUser = {parent_id: "otherParent"} as IUser;
            expect(AuthUtils.isDirectParentAccount(verifiedUser, targetUser)).toBe(false);
        });
    });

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
