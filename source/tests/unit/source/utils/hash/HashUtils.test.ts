import { HashUtils } from '@utils/hash/HashUtils';
import { ReviewConstants } from '@modules/review-service/services/io/ReviewConstants';
import crypto from 'crypto';

jest.mock('crypto', () => ({
    createHash: jest.fn().mockReturnValue({
        update: jest.fn().mockReturnThis(),
        digest: jest.fn().mockReturnValue('hashed_value')
    })
}));

describe('HashUtils', ():void => {
    describe('generateHash', ():void => {
        it('should generate a hash with default algorithm and digest', ():void => {
            const value = 'test_value';
            const result:string = HashUtils.generateHash(value);

            expect(crypto.createHash).toHaveBeenCalledWith(ReviewConstants.SHA_256);
            const hashInstance = crypto.createHash(ReviewConstants.SHA_256);
            expect(hashInstance.update).toHaveBeenCalledWith(value);
            expect(hashInstance.digest).toHaveBeenCalledWith(ReviewConstants.HEX);
            expect(result).toBe('hashed_value');
        });

        it('should generate a hash with a custom algorithm', ():void => {
            const value = 'test_value';
            const algorithm = 'sha512';
            const result:string = HashUtils.generateHash(value, algorithm);

            expect(crypto.createHash).toHaveBeenCalledWith(algorithm);
            const hashInstance = crypto.createHash(algorithm);
            expect(hashInstance.update).toHaveBeenCalledWith(value);
            expect(hashInstance.digest).toHaveBeenCalledWith(ReviewConstants.HEX);
            expect(result).toBe('hashed_value');
        });

        it('should generate a hash with a custom digest encoding', ():void => {
            const value = 'test_value';
            const digest = 'base64';
            const result:string = HashUtils.generateHash(value, ReviewConstants.SHA_256, digest);

            expect(crypto.createHash).toHaveBeenCalledWith(ReviewConstants.SHA_256);
            const hashInstance = crypto.createHash(ReviewConstants.SHA_256);
            expect(hashInstance.update).toHaveBeenCalledWith(value);
            expect(hashInstance.digest).toHaveBeenCalledWith(digest);
            expect(result).toBe('hashed_value');
        });
    });
});
