package com.hrm.rms.freelancer;

import java.time.LocalDate;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface FreelancerRepository
		extends JpaRepository<Freelancer, Long>, JpaSpecificationExecutor<Freelancer> {

	// users 테이블과 물리적 FK로 연관관계를 맺지 않고, user_id 값을 논리적 참조 키로만
	// 사용하므로 email 조건은 서브쿼리로 처리한다.
	@Query("SELECT f FROM Freelancer f WHERE f.userId = (SELECT u.id FROM User u WHERE u.email = :email)")
	Optional<Freelancer> findByUserEmail(@Param("email") String email);

	// 외부 소싱 마스터 엑셀(FREELANCER_MASTER.xlsx)에는 안정적인 고유 식별자(구 external_id)가
	// 없어, 이름/생년월일/성별 조합으로 동일 인물 여부를 판단해 중복 등록을 막는다.
	boolean existsByNameAndBirthDateAndGender(String name, LocalDate birthDate, String gender);
}
