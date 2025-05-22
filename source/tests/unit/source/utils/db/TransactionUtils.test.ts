import {TransactionUtils} from '@utils/db/TransactionUtils';

describe('TransactionUtils', (): void => {
    describe('isTransactionCommited', (): void => {
        it('should return true if transaction is committed', (): void => {
            const mockTransaction = {finished: 'commit'} as any;
            expect(TransactionUtils.isTransactionCommited(mockTransaction)).toBe(true);
        });

        it('should return false if transaction is not committed', (): void => {
            const mockTransaction = {finished: 'rollback'} as any;
            expect(TransactionUtils.isTransactionCommited(mockTransaction)).toBe(false);
        });

        it('should return false if transaction is undefined', (): void => {
            expect(TransactionUtils.isTransactionCommited(undefined as any)).toBe(false);
        });
    });

    describe('isTransactionRollbacked', (): void => {
        it('should return true if transaction is rollbacked', (): void => {
            const mockTransaction = {finished: 'rollback'} as any;
            expect(TransactionUtils.isTransactionRollbacked(mockTransaction)).toBe(true);
        });

        it('should return false if transaction is not rollbacked', (): void => {
            const mockTransaction = {finished: 'commit'} as any;
            expect(TransactionUtils.isTransactionRollbacked(mockTransaction)).toBe(false);
        });

        it('should return false if transaction is null', (): void => {
            expect(TransactionUtils.isTransactionRollbacked(null as any)).toBe(false);
        });
    });

    describe('isTransactionInProgress', (): void => {
        it('should return true if transaction is in progress', (): void => {
            const mockTransaction = {finished: 'pending'} as any;
            expect(TransactionUtils.isTransactionInProgress(mockTransaction)).toBe(true);
        });

        it('should return false if transaction is not in progress', (): void => {
            const mockTransaction = {finished: 'commit'} as any;
            expect(TransactionUtils.isTransactionInProgress(mockTransaction)).toBe(false);
        });

        it('should return false if transaction is undefined', (): void => {
            expect(TransactionUtils.isTransactionInProgress(undefined as any)).toBe(false);
        });
    });
});
