package com.hrm.rms.common.security;

import jakarta.servlet.http.HttpServletResponse;
import java.util.List;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.http.HttpMethod;
import org.springframework.security.config.annotation.method.configuration.EnableMethodSecurity;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.config.annotation.web.configurers.AbstractHttpConfigurer;
import org.springframework.security.config.http.SessionCreationPolicy;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.security.web.SecurityFilterChain;
import org.springframework.security.web.authentication.UsernamePasswordAuthenticationFilter;
import org.springframework.web.cors.CorsConfiguration;
import org.springframework.web.cors.CorsConfigurationSource;
import org.springframework.web.cors.UrlBasedCorsConfigurationSource;

@Configuration
@EnableMethodSecurity
public class SecurityConfig {

	private final JwtAuthenticationFilter jwtAuthenticationFilter;

	@Value("${cors.allowed-origins}")
	private String allowedOrigins;

	public SecurityConfig(JwtAuthenticationFilter jwtAuthenticationFilter) {
		this.jwtAuthenticationFilter = jwtAuthenticationFilter;
	}

	@Bean
	public PasswordEncoder passwordEncoder() {
		return new BCryptPasswordEncoder();
	}

	@Bean
	public SecurityFilterChain filterChain(HttpSecurity http) throws Exception {
		http
				.csrf(AbstractHttpConfigurer::disable)
				.cors(cors -> cors.configurationSource(corsConfigurationSource()))
				.sessionManagement(sm -> sm.sessionCreationPolicy(SessionCreationPolicy.STATELESS))
				.authorizeHttpRequests(auth -> auth
						.requestMatchers("/api/v1/auth/**").permitAll()
						.requestMatchers(HttpMethod.GET, "/api/v1/skills/**").permitAll()
						.requestMatchers(HttpMethod.POST, "/api/v1/skills/**").hasRole("ADMIN")
						.requestMatchers(HttpMethod.PUT, "/api/v1/skills/**").hasRole("ADMIN")
						// FREELANCER 본인 정보(자기 자신의 프로필/계약 내역)는 예외적으로 허용 - 아래의
						// ADMIN 전용 규칙보다 먼저 평가되어야 한다.
						.requestMatchers(HttpMethod.GET, "/api/v1/freelancers/me").authenticated()
						.requestMatchers(HttpMethod.PUT, "/api/v1/freelancers/me").authenticated()
						.requestMatchers(HttpMethod.GET, "/api/v1/contracts/me").authenticated()
						// 프로젝트 지원은 로그인한 FREELANCER 본인이 할 수 있다. 지원자 목록 조회는 ADMIN 전용.
						.requestMatchers(HttpMethod.POST, "/api/v1/projects/*/apply").authenticated()
						.requestMatchers(HttpMethod.GET, "/api/v1/projects/*/applicants").hasRole("ADMIN")
						// 엑셀 다운로드는 화면상 ADMIN에게만 노출되며, 프로젝트 예산 등 FREELANCER
						// 화면에는 보이지 않는 필드도 포함하므로 조회 자체를 ADMIN으로 제한한다.
						.requestMatchers(HttpMethod.GET, "/api/v1/projects/export").hasRole("ADMIN")
						// FREELANCER는 자신의 정보만 조회할 수 있어야 하므로, 프리랜서 목록/상세 조회는
						// ADMIN으로 제한한다. 계약도 동일(본인 계약은 위의 /me로 조회).
						// 프로젝트는 FREELANCER도 조회(지원)할 수 있어야 하므로 GET을 제한하지 않는다.
						.requestMatchers(HttpMethod.GET, "/api/v1/freelancers/**").hasRole("ADMIN")
						.requestMatchers(HttpMethod.POST, "/api/v1/freelancers").hasRole("ADMIN")
						.requestMatchers(HttpMethod.POST, "/api/v1/freelancers/bulk-upload").hasRole("ADMIN")
						.requestMatchers(HttpMethod.GET, "/api/v1/contracts/**").hasRole("ADMIN")
						.requestMatchers(HttpMethod.POST, "/api/v1/contracts/**").hasRole("ADMIN")
						.requestMatchers(HttpMethod.PATCH, "/api/v1/contracts/**").hasRole("ADMIN")
						.requestMatchers(HttpMethod.PUT, "/api/v1/contracts/**").hasRole("ADMIN")
						.requestMatchers(HttpMethod.POST, "/api/v1/projects/**").hasRole("ADMIN")
						.requestMatchers(HttpMethod.PUT, "/api/v1/projects/**").hasRole("ADMIN")
						.requestMatchers(HttpMethod.PATCH, "/api/v1/projects/**").hasRole("ADMIN")
						.requestMatchers(HttpMethod.PUT, "/api/v1/freelancers/**").hasRole("ADMIN")
						.requestMatchers(HttpMethod.POST, "/api/v1/freelancers/*/skills").hasRole("ADMIN")
						.requestMatchers(HttpMethod.POST, "/api/v1/freelancers/*/skills/batch").hasRole("ADMIN")
						.requestMatchers(HttpMethod.POST, "/api/v1/freelancers/*/skills/bulk-upload").hasRole("ADMIN")
						.requestMatchers(HttpMethod.PUT, "/api/v1/freelancers/*/skills/**").hasRole("ADMIN")
						.requestMatchers(HttpMethod.DELETE, "/api/v1/freelancers/*/skills/**").hasRole("ADMIN")
						.requestMatchers(HttpMethod.POST, "/api/v1/freelancers/*/evals").hasRole("ADMIN")
						.requestMatchers(HttpMethod.POST, "/api/v1/freelancers/*/evals/bulk-upload").hasRole("ADMIN")
						.requestMatchers(HttpMethod.PUT, "/api/v1/freelancers/*/evals/**").hasRole("ADMIN")
						.requestMatchers(HttpMethod.DELETE, "/api/v1/freelancers/*/evals/**").hasRole("ADMIN")
						.requestMatchers(HttpMethod.POST, "/api/v1/freelancers/*/educations").hasRole("ADMIN")
						.requestMatchers(HttpMethod.POST, "/api/v1/freelancers/*/educations/bulk-upload").hasRole("ADMIN")
						.requestMatchers(HttpMethod.PUT, "/api/v1/freelancers/*/educations/**").hasRole("ADMIN")
						.requestMatchers(HttpMethod.DELETE, "/api/v1/freelancers/*/educations/**").hasRole("ADMIN")
						.requestMatchers(HttpMethod.POST, "/api/v1/freelancers/*/careers").hasRole("ADMIN")
						.requestMatchers(HttpMethod.POST, "/api/v1/freelancers/*/careers/bulk-upload").hasRole("ADMIN")
						.requestMatchers(HttpMethod.PUT, "/api/v1/freelancers/*/careers/**").hasRole("ADMIN")
						.requestMatchers(HttpMethod.DELETE, "/api/v1/freelancers/*/careers/**").hasRole("ADMIN")
						.requestMatchers("/api/v1/users/**").hasRole("ADMIN")
						.anyRequest().authenticated())
				.exceptionHandling(eh -> eh
						.authenticationEntryPoint((request, response, ex) ->
								response.sendError(HttpServletResponse.SC_UNAUTHORIZED, "인증이 필요합니다."))
						.accessDeniedHandler((request, response, ex) ->
								response.sendError(HttpServletResponse.SC_FORBIDDEN, "접근 권한이 없습니다.")))
				.addFilterBefore(jwtAuthenticationFilter, UsernamePasswordAuthenticationFilter.class);

		return http.build();
	}

	private CorsConfigurationSource corsConfigurationSource() {
		CorsConfiguration configuration = new CorsConfiguration();
		configuration.setAllowedOrigins(List.of(allowedOrigins.split(",")));
		configuration.setAllowedMethods(List.of("GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"));
		configuration.setAllowedHeaders(List.of("*"));
		configuration.setAllowCredentials(true);

		UrlBasedCorsConfigurationSource source = new UrlBasedCorsConfigurationSource();
		source.registerCorsConfiguration("/**", configuration);
		return source;
	}
}
