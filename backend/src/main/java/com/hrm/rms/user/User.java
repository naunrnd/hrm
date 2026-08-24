package com.hrm.rms.user;

import com.hrm.rms.common.entity.BaseTimeEntity;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import lombok.AccessLevel;
import lombok.Getter;
import lombok.NoArgsConstructor;

@Getter
@Entity
@Table(name = "users")
@NoArgsConstructor(access = AccessLevel.PROTECTED)
public class User extends BaseTimeEntity {

	@Id
	@GeneratedValue(strategy = GenerationType.IDENTITY)
	private Long id;

	@Column(nullable = false, unique = true, length = 100)
	private String email;

	@Column(nullable = false)
	private String password;

	@Enumerated(EnumType.STRING)
	@Column(nullable = false, length = 20)
	private Role role;

	// ADMIN은 freelancers 테이블에 연결된 프로필이 없어 이름을 저장할 곳이 없으므로
	// users 테이블에 직접 보관한다. FREELANCER 회원가입 시에는 freelancers.name과
	// 동일한 값으로 함께 설정된다(AuthService.signup 참고).
	@Column(nullable = false, length = 50)
	private String name;

	// 상태가 정상(ACTIVE)인 계정만 로그인할 수 있다(AuthService.login 참고).
	@Enumerated(EnumType.STRING)
	@Column(nullable = false, length = 20)
	private UserStatus status = UserStatus.ACTIVE;

	public User(String email, String password, Role role, String name) {
		this.email = email;
		this.password = password;
		this.role = role;
		this.name = name;
		this.status = UserStatus.ACTIVE;
	}

	public void changePassword(String encodedPassword) {
		this.password = encodedPassword;
	}

	public void changeRole(Role role) {
		this.role = role;
	}

	public void changeStatus(UserStatus status) {
		this.status = status;
	}
}
