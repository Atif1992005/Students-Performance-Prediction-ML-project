package com.studentrisk.backend.service;

import com.studentrisk.backend.dto.StudentRequest;
import com.studentrisk.backend.dto.StudentResponse;
import com.studentrisk.backend.entity.Student;
import com.studentrisk.backend.exception.ResourceNotFoundException;
import com.studentrisk.backend.repository.StudentRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Service
public class StudentService {

    private final StudentRepository studentRepository;

    public StudentService(StudentRepository studentRepository) {
        this.studentRepository = studentRepository;
    }

    @Transactional(readOnly = true)
    public List<StudentResponse> findAll() {
        return studentRepository.findAll().stream().map(StudentResponse::from).toList();
    }

    @Transactional(readOnly = true)
    public StudentResponse findById(Long id) {
        Student student = studentRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Student not found: " + id));
        return StudentResponse.from(student);
    }

    @Transactional
    public StudentResponse create(StudentRequest request) {
        Student student = new Student();
        apply(student, request);
        return StudentResponse.from(studentRepository.save(student));
    }

    @Transactional
    public StudentResponse update(Long id, StudentRequest request) {
        Student student = studentRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Student not found: " + id));
        apply(student, request);
        return StudentResponse.from(studentRepository.save(student));
    }

    @Transactional
    public void delete(Long id) {
        if (!studentRepository.existsById(id)) {
            throw new ResourceNotFoundException("Student not found: " + id);
        }
        studentRepository.deleteById(id);
    }

    private void apply(Student student, StudentRequest request) {
        student.setCgpa(request.cgpa());
        student.setLastSemesterSgpa(request.lastSemesterSgpa());
        student.setBacklogs(request.backlogs());
        student.setPreviousSemesterInternalMarks(request.previousSemesterInternalMarks());
        student.setPreviousSemesterAttendance(request.previousSemesterAttendance());
        student.setPreviousSemesterAssignmentScore(request.previousSemesterAssignmentScore());
        student.setPreviousSemesterTestScore(request.previousSemesterTestScore());
        student.setCurrentSemesterAttendance(request.currentSemesterAttendance());
        student.setCurrentSemesterTestScore(request.currentSemesterTestScore());
        student.setAssignmentCompletionPercent(request.assignmentCompletionPercent());
    }
}
