package com.studentrisk.backend.dto;

import com.fasterxml.jackson.annotation.JsonProperty;
import com.studentrisk.backend.entity.Student;

import java.time.Instant;

public record StudentResponse(
        Long id,
        @JsonProperty("CGPA") Double cgpa,
        @JsonProperty("Last_Semester_SGPA") Double lastSemesterSgpa,
        @JsonProperty("Backlogs") Integer backlogs,
        @JsonProperty("Previous_Semester_Internal_Marks") Double previousSemesterInternalMarks,
        @JsonProperty("Previous_Semester_Attendance") Double previousSemesterAttendance,
        @JsonProperty("Previous_Semester_Assignment_Score") Double previousSemesterAssignmentScore,
        @JsonProperty("Previous_Semester_Test_Score") Double previousSemesterTestScore,
        @JsonProperty("Current_Semester_Attendance") Double currentSemesterAttendance,
        @JsonProperty("Current_Semester_Test_Score") Double currentSemesterTestScore,
        @JsonProperty("Assignment_Completion_Percent") Double assignmentCompletionPercent,
        Instant createdAt,
        Instant updatedAt
) {
    public static StudentResponse from(Student student) {
        return new StudentResponse(
                student.getId(),
                student.getCgpa(),
                student.getLastSemesterSgpa(),
                student.getBacklogs(),
                student.getPreviousSemesterInternalMarks(),
                student.getPreviousSemesterAttendance(),
                student.getPreviousSemesterAssignmentScore(),
                student.getPreviousSemesterTestScore(),
                student.getCurrentSemesterAttendance(),
                student.getCurrentSemesterTestScore(),
                student.getAssignmentCompletionPercent(),
                student.getCreatedAt(),
                student.getUpdatedAt()
        );
    }
}
