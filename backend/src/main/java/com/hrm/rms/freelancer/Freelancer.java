package com.hrm.rms.freelancer;

import com.hrm.rms.common.entity.BaseTimeEntity;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import java.time.LocalDate;
import lombok.AccessLevel;
import lombok.Getter;
import lombok.NoArgsConstructor;

@Getter
@Entity
@Table(name = "freelancers")
@NoArgsConstructor(access = AccessLevel.PROTECTED)
public class Freelancer extends BaseTimeEntity {

	@Id
	@GeneratedValue(strategy = GenerationType.IDENTITY)
	private Long id;

	// 회원가입을 통해 등록된 경우에만 연결되며, 공유받은 Pool 인력은 null일 수 있다.
	// 물리적 FK 제약을 두지 않는 논리적 참조 키이며, users.id를 값으로만 보관한다.
	@Column(name = "user_id", unique = true)
	private Long userId;

	@Column(nullable = false, length = 50)
	private String name;

	@Column(length = 20)
	private String phone;

	// 유선전화번호(사무실 등). 휴대폰(phone)과 별도로 보관하며, 두 컬럼 모두
	// 숫자만 저장한다("-" 등 구분자는 저장 전 제거).
	@Column(name = "landline_phone", length = 20)
	private String landlinePhone;

	@Enumerated(EnumType.STRING)
	@Column(nullable = false, length = 20)
	private FreelancerStatus status;

	@Column(name = "available_date")
	private LocalDate availableDate;

	@Column(name = "rating_grade", length = 10)
	private String ratingGrade;

	@Column(name = "rating_comment", columnDefinition = "text")
	private String ratingComment;

	@Enumerated(EnumType.STRING)
	@Column(name = "registration_type", nullable = false, length = 20)
	private RegistrationType registrationType;

	@Column(name = "birth_date")
	private LocalDate birthDate;

	// M: 남, F: 여
	@Column(length = 1)
	private String gender;

	// KOSA 공인 기술 등급(초급/중급/고급/특급). 내부 평가등급(ratingGrade)과는 별개의 값이다.
	@Column(name = "kosa_grade", length = 10)
	private String kosaGrade;

	// FREELANCER_MASTER 기준 월 희망단가(만원 단위).
	@Column(name = "desired_cost")
	private Integer desiredCost;

	@Column(name = "work_region", length = 50)
	private String workRegion;

	@Column(columnDefinition = "text")
	private String remark;

	@Column(length = 100)
	private String email;

	// 대표 학력(최종학위) 요약값. 고졸/전문학사/학사/석사/박사. 학교/전공 등 상세 이력은 FreelancerEducation에서 관리.
	@Column(name = "final_education", length = 20)
	private String finalEducation;

	@Column(name = "partner_company", length = 100)
	private String partnerCompany;

	public Freelancer(Long userId, String name, String phone,
			LocalDate availableDate, RegistrationType registrationType) {
		this.userId = userId;
		this.name = name;
		this.phone = normalizePhone(phone);
		this.availableDate = availableDate;
		this.registrationType = registrationType;
		this.status = FreelancerStatus.AVAILABLE;
	}

	// 숫자 외 문자("-", 공백 등)를 제거해 숫자만 저장한다. 값이 없거나 숫자가
	// 하나도 없으면 null로 저장한다.
	private static String normalizePhone(String value) {
		if (value == null) {
			return null;
		}
		String digitsOnly = value.replaceAll("[^0-9]", "");
		return digitsOnly.isEmpty() ? null : digitsOnly;
	}

	public void changeStatus(FreelancerStatus status) {
		this.status = status;
	}

	public void updateRating(String ratingGrade, String ratingComment) {
		this.ratingGrade = ratingGrade;
		this.ratingComment = ratingComment;
	}

	public void updateProfile(String name, String phone, String landlinePhone,
			FreelancerStatus status, LocalDate availableDate, LocalDate birthDate, String gender,
			String kosaGrade, Integer desiredCost, String workRegion, String remark, String email,
			String finalEducation, String partnerCompany) {
		this.name = name;
		this.phone = normalizePhone(phone);
		this.landlinePhone = normalizePhone(landlinePhone);
		this.status = status;
		this.availableDate = availableDate;
		this.birthDate = birthDate;
		this.gender = gender;
		this.kosaGrade = kosaGrade;
		this.desiredCost = desiredCost;
		this.workRegion = workRegion;
		this.remark = remark;
		this.email = email;
		this.finalEducation = finalEducation;
		this.partnerCompany = partnerCompany;
	}

	// ADMIN이 잘못 등록된 등록구분(회원가입/인력풀)을 바로잡거나, 인력풀로 등록된
	// 프리랜서를 재분류할 때 사용한다.
	public void changeRegistrationType(RegistrationType registrationType) {
		this.registrationType = registrationType;
	}

	// 한줄평 정도의 평가 코멘트. 평가등급(ratingGrade)은 별도 기능으로 관리되므로 건드리지 않는다.
	public void updateRatingComment(String ratingComment) {
		this.ratingComment = ratingComment;
	}
}
