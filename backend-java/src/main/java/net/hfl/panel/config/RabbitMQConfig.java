package net.hfl.panel.config;

import org.springframework.amqp.core.*;
import org.springframework.amqp.rabbit.connection.ConnectionFactory;
import org.springframework.amqp.rabbit.core.RabbitTemplate;
import org.springframework.amqp.support.converter.Jackson2JsonMessageConverter;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

@Configuration
public class RabbitMQConfig {

    public static final String EXCHANGE = "hfl.exchange";
    public static final String GAMESERVER_QUEUE = "hfl.gameserver.queue";
    public static final String VM_QUEUE = "hfl.vm.queue";
    public static final String NOTIFICATION_QUEUE = "hfl.notification.queue";
    public static final String AUDIT_QUEUE = "hfl.audit.queue";

    @Bean
    public TopicExchange hflExchange() {
        return new TopicExchange(EXCHANGE, true, false);
    }

    @Bean
    public Queue gameServerQueue() {
        return QueueBuilder.durable(GAMESERVER_QUEUE)
                .withArgument("x-max-priority", 10)
                .withArgument("x-dead-letter-exchange", EXCHANGE + ".dlx")
                .build();
    }

    @Bean
    public Queue vmQueue() {
        return QueueBuilder.durable(VM_QUEUE)
                .withArgument("x-max-priority", 10)
                .build();
    }

    @Bean
    public Queue notificationQueue() {
        return QueueBuilder.durable(NOTIFICATION_QUEUE).build();
    }

    @Bean
    public Queue auditQueue() {
        return QueueBuilder.durable(AUDIT_QUEUE).build();
    }

    @Bean
    public Binding gameServerBinding() {
        return BindingBuilder.bind(gameServerQueue()).to(hflExchange()).with("hfl.gameserver.#");
    }

    @Bean
    public Binding vmBinding() {
        return BindingBuilder.bind(vmQueue()).to(hflExchange()).with("hfl.vm.#");
    }

    @Bean
    public Binding notificationBinding() {
        return BindingBuilder.bind(notificationQueue()).to(hflExchange()).with("hfl.notification.#");
    }

    @Bean
    public Jackson2JsonMessageConverter messageConverter() {
        return new Jackson2JsonMessageConverter();
    }

    @Bean
    public RabbitTemplate rabbitTemplate(ConnectionFactory connectionFactory) {
        RabbitTemplate template = new RabbitTemplate(connectionFactory);
        template.setMessageConverter(messageConverter());
        return template;
    }
}
