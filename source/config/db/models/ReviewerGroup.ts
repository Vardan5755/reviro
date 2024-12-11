import Group from "@config/db/models/Group";
import Reviewer from "@config/db/models/Reviewer";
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
@Table({ tableName: "reviewer_groups", timestamps: false })
export default class ReviewerGroup extends Model
{
    @PrimaryKey
    @Default(uuidv4)
    @Column({ type: DataType.STRING, allowNull: false })
    declare reviewer_group_id: string;

    @ForeignKey(() => Reviewer)
    @Column({ type: DataType.STRING, allowNull: false })
    declare reviewer_id: string;

    @ForeignKey(() => Group)
    @Column({ type: DataType.STRING, allowNull: false })
    declare group_id: string;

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
