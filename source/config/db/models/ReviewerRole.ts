import Reviewer from "@config/db/models/Reviewer";
import Role from "@config/db/models/Role";
import {
    Column,
    DataType,
    Default,
    ForeignKey,
    Model,
    PrimaryKey,
    Table
} from "sequelize-typescript";
import { v4 as uuidv4 } from "uuid";

/**
 * Model representing a ReviewerGroup.
 */
@Table({ tableName: "reviewer_roles", timestamps: false })
export default class ReviewerRole extends Model
{
    @PrimaryKey
    @Default(uuidv4)
    @Column({ type: DataType.STRING, allowNull: false })
    declare reviewer_role_id: string;

    @ForeignKey(() => Reviewer)
    @Column({ type: DataType.STRING, allowNull: false })
    declare reviewer_id: string;

    @ForeignKey(() => Role)
    @Column({ type: DataType.STRING, allowNull: false })
    declare role_id: string;

    @Column({
        type: DataType.BIGINT,
        allowNull: false,
        defaultValue: () => Date.now()
    })
    declare created_at: number;

    @Column({
        type: DataType.BIGINT,
        allowNull: false,
        defaultValue: () => Date.now()
    })
    declare updated_at: number;
}
