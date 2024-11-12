FROM rabbitmq:3.11.1-management-alpine
COPY ["./plugins/*.ez", "$RABBITMQ_HOME/plugins/"]
RUN rabbitmq-plugins enable --offline rabbitmq_delayed_message_exchange rabbitmq_management
