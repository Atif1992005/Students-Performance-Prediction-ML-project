package com.studentrisk.backend.dto;

import com.fasterxml.jackson.annotation.JsonProperty;
import jakarta.validation.constraints.DecimalMax;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotNull;

public record StudentRequest(
        @JsonProperty("CGPA")
        @NotNull @DecimalMin("0.0") @DecimalMax("10.0") Double cgpa,
        @JsonProperty("Last_Semester_SGPA")
        @NotNull @DecimalMin("0.0") @DecimalMax("10.0") Double lastSemesterSgpa,
        @JsonProperty("Backlogs")
        @NotNull @Min(0) @Max(20) Integer backlogs,
        @JsonProperty("Previous_Semester_Internal_Marks")
        @NotNull @DecimalMin("0.0") @DecimalMax("40.0") Double previousSemesterInternalMarks,
        @JsonProperty("Previous_Semester_Attendance")
        @NotNull @DecimalMin("0.0") @DecimalMax("100.0") Double previousSemesterAttendance,
        @JsonProperty("Previous_Semester_Assignment_Score")
        @NotNull @DecimalMin("0.0") @DecimalMax("100.0") Double previousSemesterAssignmentScore,
        @JsonProperty("Previous_Semester_Test_Score")
        @NotNull @DecimalMin("0.0") @DecimalMax("100.0") Double previousSemesterTestScore,
        @JsonProperty("Current_Semester_Attendance")
        @NotNull @DecimalMin("0.0") @DecimalMax("100.0") Double currentSemesterAttendance,
        @JsonProperty("Current_Semester_Test_Score")
        @NotNull @DecimalMin("0.0") @DecimalMax("100.0") Double currentSemesterTestScore,
        @JsonProperty("Assignment_Completion_Percent")
        @NotNull @DecimalMin("0.0") @DecimalMax("100.0") Double assignmentCompletionPercent
) {
}
