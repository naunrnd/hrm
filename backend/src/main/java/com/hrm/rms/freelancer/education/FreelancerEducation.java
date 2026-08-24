package com.hrm.rms.freelancer.education;

import com.hrm.rms.common.entity.BaseTimeEntity;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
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
@Table(name = "freelancer_education")
@NoArgsConstructor(access = AccessLevel.PROTECTED)
public class FreelancerEducation extends BaseTimeEntity {

	@Id
	@GeneratedValue(strategy = GenerationType.IDENTITY)
	private Long id;

	// freelancers와 물리적 FK 제약을 두지 않는 논리적 참조 키.
	@Column(name = "freelancer_id", nullable = false)
	private Long freelancerId;

	@Column(name = "school_name", nullable = false, length = 100)
	private String schoolName;

	@Column(length = 100)
	private String major;

	// 고졸/전문학사/학사/석사/박사
	@Column(nullable = false, length = 20)
	private String degree;

	@Column(name = "graduation_date")
	private LocalDate graduationDate;

	@Column(columnDefinition = "text")
	private String remark;

	public FreelancerEducation(Long freelancerId, String schoolName, String major, String degree,
			LocalDate graduationDate, String remark) {
		this.freelancerId = freelancerId;
		this.schoolName = schoolName;
		this.major = major;
		this.degree = degree;
		this.graduationDate = graduationDate;
		this.remark = remark;
	}

	public void update(String schoolName, String major, String degree, LocalDate graduationDate, String remark) {
		this.schoolName = schoolName;
		this.major = major;
		this.degree = degree;
		this.graduationDate = graduationDate;
		this.remark = remark;
	}
}
