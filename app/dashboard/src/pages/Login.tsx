import {
  Alert,
  AlertDescription,
  AlertIcon,
  Box,
  Button,
  chakra,
  FormControl,
  HStack,
  Text,
  VStack,
  PinInput,
  PinInputField,
  Container,
  Heading,
} from "@chakra-ui/react";
import { ArrowRightOnRectangleIcon } from "@heroicons/react/24/outline";
import { zodResolver } from "@hookform/resolvers/zod";
import { FC, useEffect, useState } from "react";
import { FieldValues, useForm } from "react-hook-form";
import { useLocation, useNavigate } from "react-router-dom";
import { z } from "zod";
import { Footer } from "components/Footer";
import { Input } from "components/Input";
import { fetch } from "service/http";
import { removeAuthToken, setAuthToken } from "utils/authStorage";
import { ReactComponent as Logo } from "assets/logo.svg";
import { useTranslation } from "react-i18next";
import { Language } from "components/Language";

const schema = z.object({
  username: z.string().min(1, "login.fieldRequired"),
  password: z.string().min(1, "login.fieldRequired"),
});

const twoFASchema = z.object({
  code: z.string().length(6, "login.invalidCode"),
});

export const LogoIcon = chakra(Logo, {
  baseStyle: {
    strokeWidth: "10px",
    w: 12,
    h: 12,
  },
});

const LoginIcon = chakra(ArrowRightOnRectangleIcon, {
  baseStyle: {
    w: 5,
    h: 5,
    strokeWidth: "2px",
  },
});

export const Login: FC = () => {
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [needs2FA, setNeeds2FA] = useState(false);
  const [tempUsername, setTempUsername] = useState("");
  const navigate = useNavigate();
  const { t } = useTranslation();
  let location = useLocation();
  
  const {
    register,
    formState: { errors },
    handleSubmit,
  } = useForm({
    resolver: zodResolver(schema),
  });

  const {
    formState: { errors: errors2FA },
    handleSubmit: handleSubmit2FA,
    setValue: setCodeValue,
  } = useForm({
    resolver: zodResolver(twoFASchema),
  });

  useEffect(() => {
    removeAuthToken();
    if (location.pathname !== "/login") {
      navigate("/login", { replace: true });
    }
  }, [location, navigate]);

  const login = (values: FieldValues) => {
    setError("");
    const formData = new FormData();
    formData.append("username", values.username);
    formData.append("password", values.password);
    formData.append("grant_type", "password");
    setLoading(true);
    
    fetch("/admin/token", { method: "post", body: formData })
      .then((response) => {
        if (response.status === "need_2fa") {
          setNeeds2FA(true);
          setTempUsername(values.username);
          setLoading(false);
          return;
        }
        
        setAuthToken(response.access_token);
        navigate("/");
      })
      .catch((err) => {
        setError(err.response?._data?.detail || t("login.loginFailed"));
        setLoading(false);
      });
  };

  const verify2FA = (values: { code: string }) => {
    setError("");
    setLoading(true);
    
    fetch("/admin/2fa/verify", {
      method: "post",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        username: tempUsername,
        code: values.code,
      }),
    })
      .then((response) => {
        setAuthToken(response.access_token);
        navigate("/");
      })
      .catch((err) => {
        setError(err.response?._data?.detail || t("login.invalidCode"));
        setLoading(false);
      });
  };

  if (needs2FA) {
    return (
      <VStack justifyContent="space-between" minH="100vh" p="6" w="full">
        <Box w="full">
          <HStack justifyContent="end" w="full">
            <Language />
          </HStack>
          <Container maxW="md" centerContent>
            <VStack spacing={6} w="full" mt={8}>
              <LogoIcon />
              <Heading size="lg">{t("login.verify2FA")}</Heading>
              <Text color="gray.600" _dark={{ color: "gray.400" }} textAlign="center">
                {t("login.enter6DigitCode")}
              </Text>
              <form onSubmit={handleSubmit2FA(verify2FA)} style={{ width: "100%" }}>
                <VStack spacing={4}>
                  <FormControl>
                    <HStack justify="center">
                      <PinInput 
                        otp 
                        onChange={(value) => setCodeValue("code", value)}
                        size="lg"
                      >
                        <PinInputField />
                        <PinInputField />
                        <PinInputField />
                        <PinInputField />
                        <PinInputField />
                        <PinInputField />
                      </PinInput>
                    </HStack>
                    {errors2FA?.code && (
                      <Text color="red.500" fontSize="sm" mt={2} textAlign="center">
                        {t(errors2FA.code.message as string)}
                      </Text>
                    )}
                  </FormControl>
                  {error && (
                    <Alert status="error" rounded="md">
                      <AlertIcon />
                      <AlertDescription>{error}</AlertDescription>
                    </Alert>
                  )}
                  <Button
                    isLoading={loading}
                    type="submit"
                    w="full"
                    colorScheme="primary"
                    leftIcon={<LoginIcon />}
                  >
                    {t("login.verify")}
                  </Button>
                  <Button
                    variant="ghost"
                    onClick={() => {
                      setNeeds2FA(false);
                      setTempUsername("");
                      setError("");
                      setCodeValue("code", "");
                    }}
                  >
                    {t("login.back")}
                  </Button>
                </VStack>
              </form>
            </VStack>
          </Container>
        </Box>
        <Footer />
      </VStack>
    );
  }

  return (
    <VStack justifyContent="space-between" minH="100vh" p="6" w="full">
      <Box w="full">
        <HStack justifyContent="end" w="full">
          <Language />
        </HStack>
        <Container maxW="md" centerContent>
          <VStack spacing={6} w="full" mt={8}>
            <LogoIcon />
            <Heading size="lg">{t("login.loginYourAccount")}</Heading>
            <Text color="gray.600" _dark={{ color: "gray.400" }}>
              {t("login.welcomeBack")}
            </Text>
            <form onSubmit={handleSubmit(login)} style={{ width: "100%" }}>
              <VStack spacing={4}>
                <FormControl>
                  <Input
                    w="full"
                    placeholder={t("username")}
                    {...register("username")}
                    error={t(errors?.username?.message as string)}
                  />
                </FormControl>
                <FormControl>
                  <Input
                    w="full"
                    type="password"
                    placeholder={t("password")}
                    {...register("password")}
                    error={t(errors?.password?.message as string)}
                  />
                </FormControl>
                {error && (
                  <Alert status="error" rounded="md">
                    <AlertIcon />
                    <AlertDescription>{error}</AlertDescription>
                  </Alert>
                )}
                <Button
                  isLoading={loading}
                  type="submit"
                  w="full"
                  colorScheme="primary"
                  leftIcon={<LoginIcon />}
                >
                  {t("login")}
                </Button>
              </VStack>
            </form>
          </VStack>
        </Container>
      </Box>
      <Footer />
    </VStack>
  );
};

export default Login;