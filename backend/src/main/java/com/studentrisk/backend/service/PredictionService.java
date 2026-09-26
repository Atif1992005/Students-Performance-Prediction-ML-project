package com.studentrisk.backend.service;

import com.studentrisk.backend.dto.PredictionResponse;
import com.studentrisk.backend.dto.StudentRequest;
import com.studentrisk.backend.entity.Student;
import com.studentrisk.backend.exception.ResourceNotFoundException;
import com.studentrisk.backend.repository.StudentRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class PredictionService {

    private final FastApiPredictionClient fastApiPredictionClient;
    private final StudentRepository studentRepository;

    public PredictionService(
            FastApiPredictionClient fastApiPredictionClient,
            StudentRepository studentRepository
    ) {
        this.fastApiPredictionClient = fastApiPredictionClient;
        this.studentRepository = studentRepository;
    }

    public PredictionResponse predict(StudentRequest features) {
        return fastApiPredictionClient.predict(features);
    }

    @Transactional(readOnly = true)
    public PredictionResponse predictSavedStudent(Long id) {
        Student student = studentRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Student not found: " + id));
        return fastApiPredictionClient.predict(toFeatureRequest(student));
    }

    private static StudentRequest toFeatureRequest(Student student) {
        return new StudentRequest(
                student.getCgpa(),
                student.getLastSemesterSgpa(),
                student.getBacklogs(),
                student.getPreviousSemesterInternalMarks(),
                student.getPreviousSemesterAttendance(),
                student.getPreviousSemesterAssignmentScore(),
                student.getPreviousSemesterTestScore(),
                student.getCurrentSemesterAttendance(),
                student.getCurrentSemesterTestScore(),
                student.getAssignmentCompletionPercent()
        );
    }
}
