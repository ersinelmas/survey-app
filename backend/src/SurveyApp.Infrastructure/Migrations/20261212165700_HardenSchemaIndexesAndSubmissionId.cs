using System;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace SurveyApp.Infrastructure.Migrations
{
    /// <inheritdoc />
    public partial class HardenSchemaIndexesAndSubmissionId : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropForeignKey(
                name: "FK_SurveyResponses_Questions_QuestionId",
                table: "SurveyResponses");

            migrationBuilder.DropIndex(
                name: "IX_Users_Email",
                table: "Users");

            migrationBuilder.DropIndex(
                name: "IX_Surveys_OwnerId",
                table: "Surveys");

            migrationBuilder.DropIndex(
                name: "IX_SurveyResponses_SurveyId_RespondentToken_QuestionId_Selecte~",
                table: "SurveyResponses");

            migrationBuilder.DropIndex(
                name: "IX_SurveyResponses_SurveyId_UserId_QuestionId_SelectedOptionId",
                table: "SurveyResponses");

            migrationBuilder.DropIndex(
                name: "IX_SurveyQuestions_SurveyId",
                table: "SurveyQuestions");

            migrationBuilder.DropIndex(
                name: "IX_SurveyAssignments_UserId",
                table: "SurveyAssignments");

            migrationBuilder.DropIndex(
                name: "IX_RefreshTokens_UserId",
                table: "RefreshTokens");

            migrationBuilder.DropIndex(
                name: "IX_Questions_OwnerId",
                table: "Questions");

            migrationBuilder.DropIndex(
                name: "IX_AnswerTemplates_OwnerId",
                table: "AnswerTemplates");

            migrationBuilder.AlterColumn<string>(
                name: "Email",
                table: "Users",
                type: "character varying(254)",
                maxLength: 254,
                nullable: false,
                oldClrType: typeof(string),
                oldType: "text");

            migrationBuilder.AlterColumn<string>(
                name: "Title",
                table: "Surveys",
                type: "character varying(200)",
                maxLength: 200,
                nullable: false,
                oldClrType: typeof(string),
                oldType: "text");

            migrationBuilder.AlterColumn<string>(
                name: "Description",
                table: "Surveys",
                type: "character varying(2000)",
                maxLength: 2000,
                nullable: false,
                oldClrType: typeof(string),
                oldType: "text");

            migrationBuilder.AlterColumn<string>(
                name: "TextValue",
                table: "SurveyResponses",
                type: "character varying(1000)",
                maxLength: 1000,
                nullable: true,
                oldClrType: typeof(string),
                oldType: "text",
                oldNullable: true);

            migrationBuilder.AlterColumn<string>(
                name: "RespondentToken",
                table: "SurveyResponses",
                type: "character varying(128)",
                maxLength: 128,
                nullable: true,
                oldClrType: typeof(string),
                oldType: "text",
                oldNullable: true);

            migrationBuilder.AddColumn<Guid>(
                name: "SubmissionId",
                table: "SurveyResponses",
                type: "uuid",
                nullable: true);

            migrationBuilder.Sql("""
                UPDATE "SurveyResponses"
                SET "SubmissionId" = CASE
                    WHEN "UserId" IS NULL AND "RespondentToken" IS NULL THEN "Id"
                    ELSE md5("SurveyId"::text || ':' || COALESCE("UserId"::text, '') || ':' || COALESCE("RespondentToken", ''))::uuid
                END;
                """);

            migrationBuilder.AlterColumn<Guid>(
                name: "SubmissionId",
                table: "SurveyResponses",
                type: "uuid",
                nullable: false,
                oldClrType: typeof(Guid),
                oldType: "uuid",
                oldNullable: true);

            migrationBuilder.Sql("""
                UPDATE "Users" SET "Email" = LOWER(TRIM("Email"));
                CREATE UNIQUE INDEX "IX_Users_Email_Lower" ON "Users" (LOWER("Email"));
                """);

            migrationBuilder.AlterColumn<string>(
                name: "Text",
                table: "Questions",
                type: "character varying(1000)",
                maxLength: 1000,
                nullable: false,
                oldClrType: typeof(string),
                oldType: "text");

            migrationBuilder.AlterColumn<string>(
                name: "Name",
                table: "AnswerTemplates",
                type: "character varying(200)",
                maxLength: 200,
                nullable: false,
                oldClrType: typeof(string),
                oldType: "text");

            migrationBuilder.AlterColumn<string>(
                name: "Text",
                table: "AnswerOptions",
                type: "character varying(200)",
                maxLength: 200,
                nullable: false,
                oldClrType: typeof(string),
                oldType: "text");

            migrationBuilder.CreateIndex(
                name: "IX_Surveys_OwnerId_CreatedAt_Id",
                table: "Surveys",
                columns: new[] { "OwnerId", "CreatedAt", "Id" });

            migrationBuilder.CreateIndex(
                name: "IX_SurveyResponses_SubmissionId",
                table: "SurveyResponses",
                column: "SubmissionId");

            migrationBuilder.CreateIndex(
                name: "IX_SurveyResponses_Survey_Token_Question_FreeText",
                table: "SurveyResponses",
                columns: new[] { "SurveyId", "RespondentToken", "QuestionId" },
                unique: true,
                filter: "\"RespondentToken\" IS NOT NULL AND \"SelectedOptionId\" IS NULL");

            migrationBuilder.CreateIndex(
                name: "IX_SurveyResponses_Survey_Token_Question_Option",
                table: "SurveyResponses",
                columns: new[] { "SurveyId", "RespondentToken", "QuestionId", "SelectedOptionId" },
                unique: true,
                filter: "\"RespondentToken\" IS NOT NULL AND \"SelectedOptionId\" IS NOT NULL");

            migrationBuilder.CreateIndex(
                name: "IX_SurveyResponses_Survey_User_Question_FreeText",
                table: "SurveyResponses",
                columns: new[] { "SurveyId", "UserId", "QuestionId" },
                unique: true,
                filter: "\"UserId\" IS NOT NULL AND \"SelectedOptionId\" IS NULL");

            migrationBuilder.CreateIndex(
                name: "IX_SurveyResponses_Survey_User_Question_Option",
                table: "SurveyResponses",
                columns: new[] { "SurveyId", "UserId", "QuestionId", "SelectedOptionId" },
                unique: true,
                filter: "\"UserId\" IS NOT NULL AND \"SelectedOptionId\" IS NOT NULL");

            migrationBuilder.CreateIndex(
                name: "IX_SurveyResponses_SurveyId",
                table: "SurveyResponses",
                column: "SurveyId");

            migrationBuilder.CreateIndex(
                name: "IX_SurveyQuestions_SurveyId_QuestionId",
                table: "SurveyQuestions",
                columns: new[] { "SurveyId", "QuestionId" },
                unique: true);

            migrationBuilder.CreateIndex(
                name: "IX_SurveyAssignments_UserId_Pending",
                table: "SurveyAssignments",
                column: "UserId",
                filter: "\"IsCompleted\" = false");

            migrationBuilder.CreateIndex(
                name: "IX_RefreshTokens_UserId_Active",
                table: "RefreshTokens",
                column: "UserId",
                filter: "\"RevokedAt\" IS NULL");

            migrationBuilder.CreateIndex(
                name: "IX_Questions_OwnerId_CreatedAt_Id",
                table: "Questions",
                columns: new[] { "OwnerId", "CreatedAt", "Id" });

            migrationBuilder.CreateIndex(
                name: "IX_AnswerTemplates_OwnerId_CreatedAt_Id",
                table: "AnswerTemplates",
                columns: new[] { "OwnerId", "CreatedAt", "Id" });

            migrationBuilder.AddForeignKey(
                name: "FK_SurveyResponses_Questions_QuestionId",
                table: "SurveyResponses",
                column: "QuestionId",
                principalTable: "Questions",
                principalColumn: "Id",
                onDelete: ReferentialAction.Restrict);
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropForeignKey(
                name: "FK_SurveyResponses_Questions_QuestionId",
                table: "SurveyResponses");

            migrationBuilder.DropIndex(
                name: "IX_Surveys_OwnerId_CreatedAt_Id",
                table: "Surveys");

            migrationBuilder.DropIndex(
                name: "IX_SurveyResponses_SubmissionId",
                table: "SurveyResponses");

            migrationBuilder.DropIndex(
                name: "IX_SurveyResponses_Survey_Token_Question_FreeText",
                table: "SurveyResponses");

            migrationBuilder.DropIndex(
                name: "IX_SurveyResponses_Survey_Token_Question_Option",
                table: "SurveyResponses");

            migrationBuilder.DropIndex(
                name: "IX_SurveyResponses_Survey_User_Question_FreeText",
                table: "SurveyResponses");

            migrationBuilder.DropIndex(
                name: "IX_SurveyResponses_Survey_User_Question_Option",
                table: "SurveyResponses");

            migrationBuilder.DropIndex(
                name: "IX_SurveyResponses_SurveyId",
                table: "SurveyResponses");

            migrationBuilder.DropIndex(
                name: "IX_SurveyQuestions_SurveyId_QuestionId",
                table: "SurveyQuestions");

            migrationBuilder.DropIndex(
                name: "IX_SurveyAssignments_UserId_Pending",
                table: "SurveyAssignments");

            migrationBuilder.DropIndex(
                name: "IX_RefreshTokens_UserId_Active",
                table: "RefreshTokens");

            migrationBuilder.DropIndex(
                name: "IX_Questions_OwnerId_CreatedAt_Id",
                table: "Questions");

            migrationBuilder.DropIndex(
                name: "IX_AnswerTemplates_OwnerId_CreatedAt_Id",
                table: "AnswerTemplates");

            migrationBuilder.Sql("""
                DROP INDEX IF EXISTS "IX_Users_Email_Lower";
                """);

            migrationBuilder.DropColumn(
                name: "SubmissionId",
                table: "SurveyResponses");

            migrationBuilder.AlterColumn<string>(
                name: "Email",
                table: "Users",
                type: "text",
                nullable: false,
                oldClrType: typeof(string),
                oldType: "character varying(254)",
                oldMaxLength: 254);

            migrationBuilder.AlterColumn<string>(
                name: "Title",
                table: "Surveys",
                type: "text",
                nullable: false,
                oldClrType: typeof(string),
                oldType: "character varying(200)",
                oldMaxLength: 200);

            migrationBuilder.AlterColumn<string>(
                name: "Description",
                table: "Surveys",
                type: "text",
                nullable: false,
                oldClrType: typeof(string),
                oldType: "character varying(2000)",
                oldMaxLength: 2000);

            migrationBuilder.AlterColumn<string>(
                name: "TextValue",
                table: "SurveyResponses",
                type: "text",
                nullable: true,
                oldClrType: typeof(string),
                oldType: "character varying(1000)",
                oldMaxLength: 1000,
                oldNullable: true);

            migrationBuilder.AlterColumn<string>(
                name: "RespondentToken",
                table: "SurveyResponses",
                type: "text",
                nullable: true,
                oldClrType: typeof(string),
                oldType: "character varying(128)",
                oldMaxLength: 128,
                oldNullable: true);

            migrationBuilder.AlterColumn<string>(
                name: "Text",
                table: "Questions",
                type: "text",
                nullable: false,
                oldClrType: typeof(string),
                oldType: "character varying(1000)",
                oldMaxLength: 1000);

            migrationBuilder.AlterColumn<string>(
                name: "Name",
                table: "AnswerTemplates",
                type: "text",
                nullable: false,
                oldClrType: typeof(string),
                oldType: "character varying(200)",
                oldMaxLength: 200);

            migrationBuilder.AlterColumn<string>(
                name: "Text",
                table: "AnswerOptions",
                type: "text",
                nullable: false,
                oldClrType: typeof(string),
                oldType: "character varying(200)",
                oldMaxLength: 200);

            migrationBuilder.CreateIndex(
                name: "IX_Users_Email",
                table: "Users",
                column: "Email",
                unique: true);

            migrationBuilder.CreateIndex(
                name: "IX_Surveys_OwnerId",
                table: "Surveys",
                column: "OwnerId");

            migrationBuilder.CreateIndex(
                name: "IX_SurveyResponses_SurveyId_RespondentToken_QuestionId_Selecte~",
                table: "SurveyResponses",
                columns: new[] { "SurveyId", "RespondentToken", "QuestionId", "SelectedOptionId" },
                unique: true,
                filter: "\"RespondentToken\" IS NOT NULL");

            migrationBuilder.CreateIndex(
                name: "IX_SurveyResponses_SurveyId_UserId_QuestionId_SelectedOptionId",
                table: "SurveyResponses",
                columns: new[] { "SurveyId", "UserId", "QuestionId", "SelectedOptionId" },
                unique: true);

            migrationBuilder.CreateIndex(
                name: "IX_SurveyQuestions_SurveyId",
                table: "SurveyQuestions",
                column: "SurveyId");

            migrationBuilder.CreateIndex(
                name: "IX_SurveyAssignments_UserId",
                table: "SurveyAssignments",
                column: "UserId");

            migrationBuilder.CreateIndex(
                name: "IX_RefreshTokens_UserId",
                table: "RefreshTokens",
                column: "UserId");

            migrationBuilder.CreateIndex(
                name: "IX_Questions_OwnerId",
                table: "Questions",
                column: "OwnerId");

            migrationBuilder.CreateIndex(
                name: "IX_AnswerTemplates_OwnerId",
                table: "AnswerTemplates",
                column: "OwnerId");

            migrationBuilder.AddForeignKey(
                name: "FK_SurveyResponses_Questions_QuestionId",
                table: "SurveyResponses",
                column: "QuestionId",
                principalTable: "Questions",
                principalColumn: "Id",
                onDelete: ReferentialAction.Cascade);
        }
    }
}
