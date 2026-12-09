package app.repository;

import app.entity.FacultyMessage;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface FacultyMessageRepository extends JpaRepository<FacultyMessage, Long> {
    List<FacultyMessage> findAllByOrderByCreatedAtDesc();
}
