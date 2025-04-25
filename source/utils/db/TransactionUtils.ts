import { Transaction } from "sequelize";

export class TransactionUtils
{
    /**
     * Checks if the transaction is in commited state.
     *
     * @param transaction - The transaction to check.
     * @returns True if the transaction is in a commited state, false otherwise.
     */
    public static isTransactionCommited(transaction: Transaction): boolean
    {
        return transaction?.["finished"] === "commit";
    }

    /**
     * Checks if the transaction is in rollbacked state.
     *
     * @param transaction - The transaction to check.
     * @returns True if the transaction is in a rollbacked state, false otherwise.
     */
    public static isTransactionRollbacked(transaction: Transaction): boolean
    {
        return transaction?.["finished"] === "rollback";
    }

    /**
     * Checks if the transaction is in progress.
     *
     * @param transaction - The transaction to check.
     * @returns True if the transaction is in progress, false otherwise.
     */
    public static isTransactionInProgress(transaction: Transaction): boolean
    {
        return transaction?.["finished"] === "pending";
    }
}
