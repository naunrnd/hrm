package com.hrm.rms.auth;

import com.hrm.rms.auth.dto.LoginRequest;
import com.hrm.rms.auth.dto.LoginResponse;
import com.hrm.rms.auth.dto.RefreshRequest;
import com.hrm.rms.auth.dto.SignupRequest;
import com.hrm.rms.common.security.JwtTokenProvider;
import com.hrm.rms.freelancer.Freelancer;
import com.hrm.rms.freelancer.FreelancerRepository;
import com.hrm.rms.freelancer.RegistrationType;
import com.hrm.rms.user.Role;
import com.hrm.rms.user.User;
import com.hrm.rms.user.UserRepository;
import com.hrm.rms.user.UserStatus;
import com.hrm.rms.user.dto.UserResponse;
import org.springframework.security.authentication.BadCredentialsException;
import org.springframework.security.authentication.DisabledException;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@Transactional(readOnly = true)
public class AuthService {

	private final UserRepository userRepository;
	private final FreelancerRepository freelancerRepository;
	private final PasswordEncoder passwordEncoder;
	private final JwtTokenProvider jwtTokenProvider;
	private final RefreshTokenService refreshTokenService;

	public AuthService(UserRepository userRepository, FreelancerRepository freelancerRepository,
			PasswordEncoder passwordEncoder, JwtTokenProvider jwtTokenProvider,
			RefreshTokenService refreshTokenService) {
		this.userRepository = userRepository;
		this.freelancerRepository = freelancerRepository;
		this.passwordEncoder = passwordEncoder;
		this.jwtTokenProvider = jwtTokenProvider;
		this.refreshTokenService = refreshTokenService;
	}

	@Transactional
	public UserResponse signup(SignupRequest request) {
		if (userRepository.existsByEmail(request.email())) {
			throw new IllegalStateException("이미 가입된 이메일입니다: " + request.email());
		}

		User user = new User(request.email(), passwordEncoder.encode(request.password()), Role.FREELANCER,
				request.name());
		userRepository.save(user);

		Freelancer freelancer = new Freelancer(user.getId(), request.name(), request.phone(), null,
				RegistrationType.MEMBER);
		freelancerRepository.save(freelancer);

		return UserResponse.from(user);
	}

	@Transactional
	public LoginResponse login(LoginRequest request) {
		User user = userRepository.findByEmail(request.email())
				.orElseThrow(() -> new BadCredentialsException("이메일 또는 비밀번호가 올바르지 않습니다."));

		if (!passwordEncoder.matches(request.password(), user.getPassword())) {
			throw new BadCredentialsException("이메일 또는 비밀번호가 올바르지 않습니다.");
		}

		if (user.getStatus() != UserStatus.ACTIVE) {
			throw new DisabledException("비활성화된 계정입니다. 관리자에게 문의하세요.");
		}

		return issueTokens(user);
	}

	// access token이 만료된 뒤에도 재로그인 없이 세션을 이어가기 위한 재발급.
	// refresh token은 1회용으로 즉시 폐기(rotate)하고 새 refresh token을 함께 내려준다.
	@Transactional
	public LoginResponse refresh(RefreshRequest request) {
		Long userId = refreshTokenService.rotate(request.refreshToken());
		User user = userRepository.findById(userId)
				.orElseThrow(() -> new BadCredentialsException("유효하지 않은 refresh token입니다."));

		if (user.getStatus() != UserStatus.ACTIVE) {
			throw new DisabledException("비활성화된 계정입니다. 관리자에게 문의하세요.");
		}

		return issueTokens(user);
	}

	@Transactional
	public void logout(RefreshRequest request) {
		refreshTokenService.revoke(request.refreshToken());
	}

	private LoginResponse issueTokens(User user) {
		String accessToken = jwtTokenProvider.generateToken(user);
		String refreshToken = refreshTokenService.issue(user.getId());
		return LoginResponse.of(accessToken, refreshToken, user.getEmail(), user.getRole(),
				jwtTokenProvider.getExpirationMillis());
	}
}
