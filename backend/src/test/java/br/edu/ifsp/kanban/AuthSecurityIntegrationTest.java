package br.edu.ifsp.kanban;

import br.edu.ifsp.kanban.model.entity.Usuario;
import br.edu.ifsp.kanban.repository.UsuarioRepository;
import br.edu.ifsp.kanban.security.JwtUtil;
import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
class AuthSecurityIntegrationTest {

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private UsuarioRepository usuarioRepository;

    @Autowired
    private JwtUtil jwtUtil;

    @Autowired
    private ObjectMapper objectMapper;

    @BeforeEach
    void cleanDatabase() {
        usuarioRepository.deleteAll();
    }

    @Test
    void protectedEndpointShouldRejectUnauthenticatedRequest() throws Exception {
        mockMvc.perform(get("/api/pagina/1"))
                .andExpect(status().isForbidden());
    }

    @Test
    void registerHashesPasswordAndJwtLoginGrantsAccessToProtectedRoutes() throws Exception {
        String registerPayload = """
                {
                  "nome": "Elton Araujo",
                  "email": "elton@example.com",
                  "senha": "StrongPassword#2026"
                }
                """;

        mockMvc.perform(post("/api/usuario")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(registerPayload))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.email").value("elton@example.com"));

        Usuario persisted = usuarioRepository.findByEmail("elton@example.com").orElseThrow();
        assertThat(persisted.getSenha()).isNotEqualTo("StrongPassword#2026");
        assertThat(persisted.getSenha()).startsWith("$2");

        String loginPayload = """
                {
                  "email": "elton@example.com",
                  "senha": "StrongPassword#2026"
                }
                """;

        MvcResult loginResult = mockMvc.perform(post("/api/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(loginPayload))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.token").isNotEmpty())
                .andReturn();

        JsonNode json = objectMapper.readTree(loginResult.getResponse().getContentAsString());
        String token = json.get("token").asText();
        assertThat(jwtUtil.tokenValido(token)).isTrue();
        assertThat(jwtUtil.extrairEmail(token)).isEqualTo("elton@example.com");

        mockMvc.perform(get("/api/usuario/email/elton@example.com")
                        .header("Authorization", "Bearer " + token))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.nome").value("Elton Araujo"));
    }

    @Test
    void invalidPasswordShouldReturnUnauthorized() throws Exception {
        String registerPayload = """
                {
                  "nome": "Test User",
                  "email": "test@example.com",
                  "senha": "CorrectPassword123"
                }
                """;

        mockMvc.perform(post("/api/usuario")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(registerPayload))
                .andExpect(status().isCreated());

        String badLoginPayload = """
                {
                  "email": "test@example.com",
                  "senha": "WrongPassword"
                }
                """;

        mockMvc.perform(post("/api/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(badLoginPayload))
                .andExpect(status().isUnauthorized());
    }
}
